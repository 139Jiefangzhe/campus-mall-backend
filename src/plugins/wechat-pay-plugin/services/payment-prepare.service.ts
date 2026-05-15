/**
 * 模块：M6-支付集成
 * 文件：支付参数准备服务
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 *
 * 功能说明：
 * 为小程序端提供获取JSAPI调起支付参数的服务。
 * 小程序端调用此接口获取支付参数后，调用 wx.requestPayment 调起支付。
 */

import { Injectable } from '@nestjs/common';
import { Logger } from '@vendure/core';
import {
  RequestContext,
  ID,
  OrderService,
  UserInputError,
  InternalServerError,
  IllegalOperationError,
} from '@vendure/core';
import { WechatPaySdkService } from './wechat-pay-sdk.service';

/**
 * JSAPI调起支付参数
 */
export interface PaymentPrepareResult {
  /** 小程序AppID */
  appId: string;
  /** 时间戳（秒） */
  timeStamp: string;
  /** 随机字符串 */
  nonceStr: string;
  /** 订单详情扩展字符串 */
  package: string;
  /** 签名方式 */
  signType: string;
  /** 签名值 */
  paySign: string;
}

@Injectable()
export class PaymentPrepareService {
  

  constructor(
    private readonly wechatPaySdk: WechatPaySdkService,
    private readonly orderService: OrderService,
  ) {}

  /**
   * 准备支付参数
   * 根据订单ID获取JSAPI调起支付所需参数
   *
   * 流程：
   * 1. 查询订单信息
   * 2. 验证订单状态（必须是ArrangingPayment状态）
   * 3. 验证当前用户是否有权支付该订单
   * 4. 调用微信统一下单API
   * 5. 生成JSAPI调起支付参数
   *
   * @param ctx - 请求上下文（包含当前用户信息）
   * @param orderId - 订单ID
   * @returns JSAPI调起支付参数
   */
  async preparePayment(ctx: RequestContext, orderId: ID): Promise<PaymentPrepareResult> {
    Logger.log(`[准备支付] 开始准备支付参数, 订单ID: ${orderId}`);

    // 1. 查询订单
    const order = await this.orderService.findOne(ctx, orderId);
    if (!order) {
      throw new UserInputError(`订单不存在: ${orderId}`);
    }

    // 2. 验证订单状态（必须是可支付状态）
    const payableStates = ['AddingItems', 'ArrangingPayment'];
    if (!payableStates.includes(order.state)) {
      throw new IllegalOperationError(`订单当前状态不允许支付: ${order.state}`);
    }

    // 3. 验证订单归属（当前用户是否拥有该订单）
    if (order.customer?.id !== ctx.activeCustomerId) {
      throw new UserInputError('无权支付该订单');
    }

    // 4. 获取用户openid
    // openid存储在customer的customFields中，由微信登录时写入
    const openid = (order.customer?.customFields as any)?.openid as string;
    if (!openid) {
      throw new InternalServerError('用户未绑定微信，无法发起支付');
    }

    // 5. 调用微信统一下单
    const amountInCents = Math.round(order.totalWithTax / 100);

    try {
      const unifiedResult = await this.wechatPaySdk.unifiedOrder({
        outTradeNo: order.code,
        description: `校园商城订单-${order.code}`,
        amount: amountInCents,
        openid,
        notifyUrl: process.env.WECHAT_NOTIFY_URL || '',
        attach: JSON.stringify({ orderId: order.id }),
      });

      // 6. 生成JSAPI调起支付参数
      const jsapiParams = this.wechatPaySdk.generateJsapiParams(unifiedResult.prepayId);

      Logger.log(`[准备支付] 支付参数准备完成, 订单: ${order.code}, prepay_id: ${unifiedResult.prepayId}`);

      return jsapiParams;
    } catch (error: any) {
      Logger.error(`[准备支付] 准备支付参数失败: ${orderId}`, error.message);
      throw new InternalServerError(`支付参数准备失败: ${error.message}`);
    }
  }
}
