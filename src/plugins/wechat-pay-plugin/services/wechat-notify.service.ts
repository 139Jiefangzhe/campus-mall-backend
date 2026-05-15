/**
 * 模块：M6-支付集成
 * 文件：微信支付回调处理服务
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 *
 * 功能说明：
 * 处理微信支付异步回调通知，包括支付结果通知和退款结果通知。
 * 核心要求：幂等性处理（基于Redis分布式锁），确保同一笔订单不会重复处理。
 * 处理流程：获取锁 -> 验签 -> 解密 -> 检查订单状态 -> 更新订单 -> 录入发货信息 -> 释放锁
 */

import { Injectable } from '@nestjs/common';
import { Logger } from '@vendure/core';
import {
  OrderService,
  PaymentService,
  RequestContext,
  ID,
  Order,
  TransactionalConnection,
  OrderState,
} from '@vendure/core';
import Redis from 'ioredis';
import { WechatPaySdkService, ShippingGoodsItem } from './wechat-pay-sdk.service';

/**
 * 回调处理响应
 */
export interface NotifyResponse {
  /** 返回状态码，SUCCESS/FAIL */
  code: string;
  /** 返回信息 */
  message: string;
}

/**
 * 解密后的支付回调数据
 */
interface DecryptedPaymentNotify {
  /** 商户订单号 */
  out_trade_no: string;
  /** 微信支付订单号 */
  transaction_id: string;
  /** 交易状态 */
  trade_state: string;
  /** 交易类型 */
  trade_type?: string;
  /** 付款银行 */
  bank_type?: string;
  /** 订单金额 */
  amount?: {
    total?: number;
    payer_total?: number;
    currency?: string;
  };
  /** 用户标识 */
  payer?: {
    openid?: string;
  };
  /** 附加数据 */
  attach?: string;
  /** 支付完成时间 */
  success_time?: string;
}

/**
 * 解密后的退款回调数据
 */
interface DecryptedRefundNotify {
  /** 微信支付退款单号 */
  refund_id: string;
  /** 商户退款单号 */
  out_refund_no: string;
  /** 微信支付订单号 */
  transaction_id: string;
  /** 商户订单号 */
  out_trade_no: string;
  /** 退款渠道 */
  channel?: string;
  /** 退款状态 */
  refund_status: string;
  /** 退款成功时间 */
  success_time?: string;
  /** 退款金额信息 */
  amount?: {
    refund?: number;
    total?: number;
    payer_total?: number;
    payer_refund?: number;
  };
  /** 退款出资账户 */
  user_received_account?: string;
}

@Injectable()
export class WechatNotifyService {
  
  private readonly redis: Redis;

  /** 分布式锁过期时间（秒） */
  private readonly LOCK_EXPIRE_SECONDS = 30;
  /** 分布式锁key前缀 */
  private readonly LOCK_KEY_PREFIX = 'payment:notify';

  constructor(
    private readonly wechatPaySdk: WechatPaySdkService,
    private readonly orderService: OrderService,
    private readonly paymentService: PaymentService,
    private readonly connection: TransactionalConnection,
  ) {
    // 初始化Redis连接（使用独立连接，避免与Vendure session store冲突）
    const redisHost = process.env.REDIS_HOST || 'localhost';
    const redisPort = parseInt(process.env.REDIS_PORT || '6379', 10);
    const redisPassword = process.env.REDIS_PASSWORD || undefined;

    this.redis = new Redis({
      host: redisHost,
      port: redisPort,
      password: redisPassword,
      db: 1, // 使用db1，避免与Vendure默认session冲突
      retryStrategy: (times) => Math.min(times * 50, 2000),
    });

    Logger.log('[回调服务] 微信支付回调处理服务已初始化');
  }

  /**
   * 处理支付结果通知
   * 核心方法，包含完整的幂等性处理流程
   *
   * @param headers - HTTP请求头
   * @param body - 请求体原始字符串
   * @returns 处理结果响应
   */
  async handlePaymentNotify(headers: any, body: string): Promise<NotifyResponse> {
    Logger.log('[支付回调] 收到支付结果通知');

    // 解析通知数据，获取商户订单号
    let notifyData: any;
    let outTradeNo: string;

    try {
      notifyData = JSON.parse(body);
      outTradeNo = notifyData.out_trade_no;
    } catch (error) {
      Logger.error('[支付回调] 解析请求体失败', error);
      // 即使解析失败也返回SUCCESS，避免微信重复通知
      return { code: 'SUCCESS', message: 'OK' };
    }

    if (!outTradeNo) {
      Logger.error('[支付回调] 缺少商户订单号');
      return { code: 'FAIL', message: 'Missing out_trade_no' };
    }

    // 1. 获取分布式锁（防止重复处理同一笔订单的回调）
    const lockKey = `${this.LOCK_KEY_PREFIX}:${outTradeNo}`;
    const locked = await this.redis.set(lockKey, '1', 'EX', this.LOCK_EXPIRE_SECONDS, 'NX');

    if (!locked) {
      Logger.warn(`[支付回调] 重复回调，已忽略: ${outTradeNo}`);
      // 返回SUCCESS，告诉微信不要再通知了
      return { code: 'SUCCESS', message: 'OK' };
    }

    try {
      // 2. 验签 - 验证请求是否来自微信支付
      const valid = await this.wechatPaySdk.verifySignature(headers, body);
      if (!valid) {
        Logger.error(`[支付回调] 签名验证失败: ${outTradeNo}`);
        // 验签失败返回FAIL，让微信重新发送通知
        return { code: 'FAIL', message: 'Invalid signature' };
      }

      // 3. 解密回调数据
      const decrypted = (await this.wechatPaySdk.decryptNotifyData(
        notifyData.resource,
      )) as DecryptedPaymentNotify;

      Logger.log(
        `[支付回调] 解密成功, 订单号: ${decrypted.out_trade_no}, 状态: ${decrypted.trade_state}`,
      );

      // 4. 查询Vendure订单，检查是否已处理
      const order = await this.orderService.findOneByCode(
        RequestContext.empty(),
        decrypted.out_trade_no,
      );

      if (!order) {
        Logger.error(`[支付回调] 订单不存在: ${decrypted.out_trade_no}`);
        return { code: 'SUCCESS', message: 'Order not found' };
      }

      // 检查订单状态 - 如果已经支付完成，直接返回成功（幂等性保障）
      const paidStates: OrderState[] = ['PaymentSettled', 'PaymentAuthorized', 'Shipped', 'Delivered', 'Cancelled'];
      if (paidStates.includes(order.state as OrderState)) {
        Logger.log(`[支付回调] 订单已处理，跳过: ${outTradeNo}, 当前状态: ${order.state}`);
        return { code: 'SUCCESS', message: 'OK' };
      }

      // 只处理支付成功的通知
      if (decrypted.trade_state !== 'SUCCESS') {
        Logger.warn(`[支付回调] 非成功状态，跳过处理: ${outTradeNo}, 状态: ${decrypted.trade_state}`);
        return { code: 'SUCCESS', message: `Trade state: ${decrypted.trade_state}` };
      }

      // 5. 更新订单状态 - 将订单从ArrangingPayment转移到PaymentSettled
      const ctx = RequestContext.empty();
      const payment = order.payments.find((p) => p.transactionId === decrypted.transaction_id);

      if (payment) {
        // 更新现有Payment为Settled状态
        await this.paymentService.settlePayment(ctx, order.id, payment.id);
        Logger.log(`[支付回调] 支付已结算: ${outTradeNo}, paymentId: ${payment.id}`);
      } else {
        Logger.warn(`[支付回调] 未找到对应Payment记录: ${outTradeNo}, transactionId: ${decrypted.transaction_id}`);
      }

      // 6. 录入发货信息（微信交易结算管理要求）
      // 发货信息录入为异步操作，失败不影响主流程
      try {
        await this.uploadShippingInfoInternal(order, decrypted);
      } catch (shippingError) {
        Logger.error(`[支付回调] 发货信息录入失败（非关键）: ${outTradeNo}`, shippingError);
      }

      Logger.log(`[支付回调] 处理成功: ${outTradeNo}`);
      return { code: 'SUCCESS', message: 'OK' };
    } catch (error: any) {
      Logger.error(`[支付回调] 处理失败: ${outTradeNo}`, error.stack);
      // 出现异常时返回FAIL，让微信重试
      return { code: 'FAIL', message: error.message || 'Internal error' };
    } finally {
      // 7. 释放分布式锁
      await this.redis.del(lockKey);
      Logger.debug(`[支付回调] 分布式锁已释放: ${lockKey}`);
    }
  }

  /**
   * 处理退款结果通知
   * 处理微信退款的异步回调通知
   *
   * @param headers - HTTP请求头
   * @param body - 请求体原始字符串
   * @returns 处理结果响应
   */
  async handleRefundNotify(headers: any, body: string): Promise<NotifyResponse> {
    Logger.log('[退款回调] 收到退款结果通知');

    // 解析通知数据
    let notifyData: any;
    let outRefundNo: string;

    try {
      notifyData = JSON.parse(body);
      outRefundNo = notifyData.out_refund_no;
    } catch (error) {
      Logger.error('[退款回调] 解析请求体失败', error);
      return { code: 'SUCCESS', message: 'OK' };
    }

    if (!outRefundNo) {
      Logger.error('[退款回调] 缺少商户退款单号');
      return { code: 'FAIL', message: 'Missing out_refund_no' };
    }

    // 1. 获取分布式锁
    const lockKey = `${this.LOCK_KEY_PREFIX}:refund:${outRefundNo}`;
    const locked = await this.redis.set(lockKey, '1', 'EX', this.LOCK_EXPIRE_SECONDS, 'NX');

    if (!locked) {
      Logger.warn(`[退款回调] 重复回调，已忽略: ${outRefundNo}`);
      return { code: 'SUCCESS', message: 'OK' };
    }

    try {
      // 2. 验签
      const valid = await this.wechatPaySdk.verifySignature(headers, body);
      if (!valid) {
        Logger.error(`[退款回调] 签名验证失败: ${outRefundNo}`);
        return { code: 'FAIL', message: 'Invalid signature' };
      }

      // 3. 解密回调数据
      const decrypted = (await this.wechatPaySdk.decryptNotifyData(
        notifyData.resource,
      )) as DecryptedRefundNotify;

      Logger.log(
        `[退款回调] 解密成功, 退款单号: ${decrypted.out_refund_no}, 状态: ${decrypted.refund_status}`,
      );

      // 4. 更新退款状态
      await this.updateRefundStatus(decrypted);

      Logger.log(`[退款回调] 处理成功: ${outRefundNo}`);
      return { code: 'SUCCESS', message: 'OK' };
    } catch (error: any) {
      Logger.error(`[退款回调] 处理失败: ${outRefundNo}`, error.stack);
      return { code: 'FAIL', message: error.message || 'Internal error' };
    } finally {
      // 5. 释放分布式锁
      await this.redis.del(lockKey);
    }
  }

  /**
   * 录入发货信息
   * 调用微信支付发货信息录入API，满足微信交易结算管理要求
   *
   * @param order - Vendure订单实体
   * @param paymentData - 支付回调数据（可选）
   */
  async uploadShippingInfo(order: Order, paymentData?: DecryptedPaymentNotify): Promise<void> {
    // 如果没有提供transaction_id，从订单关联的支付记录中查找
    let transactionId = paymentData?.transaction_id;

    if (!transactionId) {
      // 从订单支付记录中获取微信支付订单号
      const payment = order.payments.find((p) => p.method === 'wechat-pay');
      if (payment?.metadata && (payment.metadata as any)['transactionId']) {
        transactionId = (payment.metadata as any)['transactionId'] as string;
      }
    }

    if (!transactionId) {
      Logger.warn(`[发货信息] 订单缺少微信支付交易号: ${order.code}`);
      return;
    }

    await this.uploadShippingInfoInternal(order, { transaction_id: transactionId } as DecryptedPaymentNotify);
  }

  // ==================== 私有方法 ====================

  /**
   * 内部方法：录入发货信息
   *
   * @param order - Vendure订单
   * @param paymentData - 支付数据
   */
  private async uploadShippingInfoInternal(
    order: Order,
    paymentData: DecryptedPaymentNotify,
  ): Promise<void> {
    // 构建商品列表
    const goodsList: ShippingGoodsItem[] = order.lines.map((line) => ({
      merchantGoodsId: line.productVariant.sku || line.productVariant.id.toString(),
      goodsName: line.productVariant.name,
      goodsNum: line.quantity,
      unitPrice: Math.round(line.unitPriceWithTax * 100), // 转换为分
    }));

    // 判断物流类型：1-实体发货，2-虚拟发货
    const logisticsType = this.isVirtualOrder(order) ? 2 : 1;

    // 发货模式：1-统一发货
    const shippingMode = 1;

    // 获取收货人信息
    const shippingAddress = order.shippingAddress;
    const receiver = shippingAddress
      ? {
          name: `${shippingAddress.firstName || ''}${shippingAddress.lastName || ''}`.trim() || '未知',
          address: `${shippingAddress.streetLine1 || ''} ${shippingAddress.streetLine2 || ''}`.trim(),
          tel: shippingAddress.phoneNumber || '00000000000',
        }
      : undefined;

    try {
      const result = await this.wechatPaySdk.uploadShippingInfo({
        transactionId: paymentData.transaction_id,
        outTradeNo: order.code,
        logisticsType,
        shippingMode,
        receiver,
      });

      if (result.code === 'SUCCESS') {
        Logger.log(`[发货信息] 录入成功: ${order.code}`);
      } else {
        Logger.warn(`[发货信息] 录入返回非成功: ${order.code}, ${result.message}`);
      }
    } catch (error: any) {
      Logger.error(`[发货信息] 录入异常: ${order.code}`, error.message);
      // 发货信息录入失败不阻塞主流程
    }
  }

  /**
   * 更新退款状态
   * 根据退款回调数据更新Vendure系统中的退款记录
   *
   * @param data - 解密后的退款回调数据
   */
  private async updateRefundStatus(data: DecryptedRefundNotify): Promise<void> {
    try {
      // 查找对应的订单
      const order = await this.orderService.findOneByCode(
        RequestContext.empty(),
        data.out_trade_no,
      );

      if (!order) {
        Logger.warn(`[退款状态更新] 订单不存在: ${data.out_trade_no}`);
        return;
      }

      // 根据退款状态处理
      switch (data.refund_status) {
        case 'SUCCESS':
          Logger.log(`[退款状态更新] 退款成功: ${data.out_refund_no}`);
          break;
        case 'CLOSED':
          Logger.log(`[退款状态更新] 退款关闭: ${data.out_refund_no}`);
          break;
        case 'ABNORMAL':
          Logger.warn(`[退款状态更新] 退款异常: ${data.out_refund_no}`);
          break;
        default:
          Logger.log(`[退款状态更新] 退款状态: ${data.refund_status}`);
      }

      // TODO: 可扩展更新自定义退款实体状态
    } catch (error: any) {
      Logger.error(`[退款状态更新] 更新失败: ${data.out_refund_no}`, error.message);
    }
  }

  /**
   * 判断是否为虚拟订单
   * 根据订单商品判断是否需要实体物流
   *
   * @param order - Vendure订单
   * @returns 是否为虚拟订单
   */
  private isVirtualOrder(order: Order): boolean {
    // 根据订单的配送方式判断
    const deliveryType = (order.customFields as any)?.deliveryType;
    if (deliveryType === 'virtual') {
      return true;
    }

    // 默认需要实体发货
    return false;
  }

  /**
   * 服务销毁时关闭Redis连接
   */
  onModuleDestroy() {
    if (this.redis) {
      this.redis.disconnect();
      Logger.log('[回调服务] Redis连接已关闭');
    }
  }
}
