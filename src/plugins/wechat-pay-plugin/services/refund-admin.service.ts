/**
 * 模块：M6-支付集成
 * 文件：退款管理服务（Admin）
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 *
 * 功能说明：
 * 提供退款管理功能，包括处理退款申请、查询退款列表、手动发起退款等。
 * 仅管理员可调用，配合Vendure权限系统使用。
 */

import { Injectable } from '@nestjs/common';
import { Logger } from '@vendure/core';
import {
  RequestContext,
  ID,
  OrderService,
  PaymentService,
  UserInputError,
  InternalServerError,
  ListQueryOptions,
  PaginatedList,
  TransactionalConnection,
  Order,
} from '@vendure/core';
import { WechatPaySdkService } from './wechat-pay-sdk.service';

/**
 * 退款记录接口
 */
export interface Refund {
  id: ID;
  outRefundNo: string;
  refundId?: string;
  refundAmount: number;
  reason?: string;
  status: RefundStatus;
  createdAt: Date;
  updatedAt: Date;
  successTime?: Date;
}

/**
 * 退款状态枚举
 */
export enum RefundStatus {
  /** 待处理 */
  PENDING = 'pending',
  /** 处理中 */
  PROCESSING = 'processing',
  /** 已同意 */
  APPROVED = 'approved',
  /** 已拒绝 */
  REJECTED = 'rejected',
  /** 退款成功 */
  SUCCESS = 'success',
  /** 退款失败 */
  FAILED = 'failed',
  /** 退款关闭 */
  CLOSED = 'closed',
}

/**
 * 退款列表查询结果
 */
export interface RefundList {
  items: Refund[];
  totalItems: number;
}

/**
 * 退款处理结果
 */
export interface RefundProcessResult {
  refund: Refund;
  wechatResult?: {
    refundId: string;
    status: string;
  };
}

@Injectable()
export class RefundAdminService {
  

  constructor(
    private readonly wechatPaySdk: WechatPaySdkService,
    private readonly orderService: OrderService,
    private readonly paymentService: PaymentService,
    private readonly connection: TransactionalConnection,
  ) {}

  /**
   * 处理退款申请
   * 管理员审核退款申请，同意或拒绝
   *
   * @param ctx - 请求上下文
   * @param refundId - 退款申请ID
   * @param approved - 是否同意退款
   * @param reason - 处理意见/拒绝原因
   * @returns 退款处理结果
   */
  async processRefund(
    ctx: RequestContext,
    refundId: ID,
    approved: boolean,
    reason?: string,
  ): Promise<RefundProcessResult> {
    Logger.log(`[退款处理] 开始处理退款申请: ${refundId}, 同意: ${approved}`);

    // 1. 查询退款记录
    const refund = await this.findRefundById(refundId);
    if (!refund) {
      throw new UserInputError(`退款记录不存在: ${refundId}`);
    }

    // 检查退款状态是否允许处理
    if (refund.status !== RefundStatus.PENDING && refund.status !== RefundStatus.PROCESSING) {
      throw new UserInputError(`退款申请当前状态不允许处理: ${refund.status}`);
    }

    if (!approved) {
      // 拒绝退款申请
      await this.updateRefundStatus(refundId, RefundStatus.REJECTED, { rejectReason: reason });
      Logger.log(`[退款处理] 已拒绝退款申请: ${refundId}, 原因: ${reason}`);

      return {
        refund: {
          ...refund,
          status: RefundStatus.REJECTED,
        },
      };
    }

    // 同意退款，调用微信支付退款API
    try {
      // 2. 查询关联订单
      const order = await this.getOrderByRefund(refund);
      if (!order) {
        throw new InternalServerError(`退款关联的订单不存在`);
      }

      // 3. 获取微信支付交易号
      const transactionId = await this.getWechatTransactionId(order);
      if (!transactionId) {
        throw new InternalServerError('订单缺少微信支付交易号，无法发起退款');
      }

      // 4. 更新退款状态为处理中
      await this.updateRefundStatus(refundId, RefundStatus.PROCESSING);

      // 5. 调用微信退款API
      const refundResult = await this.wechatPaySdk.refund({
        transactionId,
        outRefundNo: refund.outRefundNo,
        totalAmount: Math.round(order.totalWithTax / 100), // 订单总金额（分）
        refundAmount: Math.round(refund.refundAmount / 100), // 退款金额（分）
        reason: refund.reason || reason || '用户申请退款',
      });

      // 6. 更新退款状态为已同意，记录微信退款ID
      await this.updateRefundStatus(refundId, RefundStatus.APPROVED, {
        wechatRefundId: refundResult.refundId,
        wechatStatus: refundResult.status,
      });

      Logger.log(`[退款处理] 退款申请已同意并提交微信: ${refundId}, 微信退款ID: ${refundResult.refundId}`);

      return {
        refund: {
          ...refund,
          status: RefundStatus.APPROVED,
          refundId: refundResult.refundId,
        },
        wechatResult: {
          refundId: refundResult.refundId,
          status: refundResult.status,
        },
      };
    } catch (error: any) {
      // 退款失败，更新状态
      await this.updateRefundStatus(refundId, RefundStatus.FAILED, {
        errorMessage: error.message,
      });

      Logger.error(`[退款处理] 退款失败: ${refundId}`, error.stack);
      throw new InternalServerError(`退款处理失败: ${error.message}`);
    }
  }

  /**
   * 查询退款列表
   * 管理员查询所有退款记录
   *
   * @param ctx - 请求上下文
   * @param options - 查询选项（分页、过滤、排序）
   * @returns 退款列表
   */
  async findRefunds(
    ctx: RequestContext,
    options: ListQueryOptions<any>,
  ): Promise<RefundList> {
    const { skip = 0, take = 20, filter, sort } = options;

    // 构建查询条件
    const whereClause: any = {};

    if (filter?.status?.eq) {
      whereClause.status = filter.status.eq;
    }

    if (filter?.outRefundNo?.contains) {
      whereClause.outRefundNo = { $like: `%${filter.outRefundNo.contains}%` };
    }

    // TODO: 使用TypeORM查询退款记录
    // 以下为示例实现，实际应查询退款实体
    const [items, totalItems] = await this.connection.rawConnection
      .getRepository('Refund')
      .findAndCount({
        where: whereClause,
        skip,
        take,
        order: sort || { createdAt: 'DESC' },
      });

    return {
      items: items as Refund[],
      totalItems,
    };
  }

  /**
   * 手动发起退款
   * 管理员主动发起退款（无需用户申请）
   *
   * @param ctx - 请求上下文
   * @param orderId - 订单ID
   * @param amount - 退款金额（分），不传则全额退款
   * @param reason - 退款原因
   * @returns 退款处理结果
   */
  async manualRefund(
    ctx: RequestContext,
    orderId: ID,
    amount?: number,
    reason?: string,
  ): Promise<RefundProcessResult> {
    Logger.log(`[手动退款] 订单: ${orderId}, 金额: ${amount || '全额'}分`);

    // 1. 查询订单
    const order = await this.orderService.findOne(ctx, orderId);
    if (!order) {
      throw new UserInputError(`订单不存在: ${orderId}`);
    }

    // 2. 验证订单状态（只有已支付的订单才能退款）
    const refundableStates = ['PaymentSettled', 'PaymentAuthorized', 'Shipped', 'Delivered'];
    if (!refundableStates.includes(order.state)) {
      throw new UserInputError(`订单当前状态不允许退款: ${order.state}`);
    }

    // 3. 确定退款金额
    const refundAmount = amount || order.totalWithTax;
    if (refundAmount <= 0) {
      throw new UserInputError('退款金额必须大于0');
    }
    if (refundAmount > order.totalWithTax) {
      throw new UserInputError('退款金额不能超过订单金额');
    }

    // 4. 生成退款单号
    const outRefundNo = `REF${Date.now()}${Math.floor(Math.random() * 1000)}`;

    // 5. 创建退款记录
    const refund = await this.createRefundRecord({
      outRefundNo,
      orderId,
      refundAmount,
      reason: reason || '管理员手动退款',
      status: RefundStatus.PENDING,
    });

    // 6. 直接处理退款（管理员发起的无需再次审核）
    return this.processRefund(ctx, refund.id, true, reason);
  }

  /**
   * 查询退款状态
   * 主动向微信支付查询退款状态
   *
   * @param ctx - 请求上下文
   * @param refundId - 退款ID
   * @returns 退款信息
   */
  async queryRefundStatus(ctx: RequestContext, refundId: ID): Promise<Refund> {
    const refund = await this.findRefundById(refundId);
    if (!refund) {
      throw new UserInputError(`退款记录不存在: ${refundId}`);
    }

    // 如果有微信退款单号，主动查询微信退款状态
    if (refund.refundId) {
      try {
        const wechatResult = await this.wechatPaySdk.queryRefund(refund.outRefundNo);

        // 同步微信退款状态到本地
        let localStatus = refund.status;
        switch (wechatResult.status) {
          case 'SUCCESS':
            localStatus = RefundStatus.SUCCESS;
            break;
          case 'CLOSED':
            localStatus = RefundStatus.CLOSED;
            break;
          case 'ABNORMAL':
            localStatus = RefundStatus.FAILED;
            break;
          default:
            break;
        }

        if (localStatus !== refund.status) {
          await this.updateRefundStatus(refundId, localStatus, {
            wechatStatus: wechatResult.status,
          });
          refund.status = localStatus;
        }
      } catch (error: any) {
        Logger.error(`[退款查询] 查询微信退款状态失败: ${refundId}`, error.message);
      }
    }

    return refund;
  }

  // ==================== 私有方法 ====================

  /**
   * 根据ID查询退款记录
   */
  private async findRefundById(refundId: ID): Promise<Refund | null> {
    try {
      const result = await this.connection.rawConnection
        .getRepository('Refund')
        .findOne({ where: { id: refundId } });

      return result as Refund | null;
    } catch {
      return null;
    }
  }

  /**
   * 更新退款状态
   */
  private async updateRefundStatus(
    refundId: ID,
    status: RefundStatus,
    extraData?: Record<string, any>,
  ): Promise<void> {
    try {
      await this.connection.rawConnection
        .getRepository('Refund')
        .update(refundId, {
          status,
          ...extraData,
          updatedAt: new Date(),
        });
    } catch (error: any) {
      Logger.error(`[退款状态更新] 失败: ${refundId}`, error.message);
      throw new InternalServerError(`更新退款状态失败: ${error.message}`);
    }
  }

  /**
   * 创建退款记录
   */
  private async createRefundRecord(data: {
    outRefundNo: string;
    orderId: ID;
    refundAmount: number;
    reason: string;
    status: RefundStatus;
  }): Promise<Refund> {
    try {
      const result = await this.connection.rawConnection
        .getRepository('Refund')
        .save({
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

      return result as Refund;
    } catch (error: any) {
      Logger.error(`[创建退款] 失败`, error.message);
      throw new InternalServerError(`创建退款记录失败: ${error.message}`);
    }
  }

  /**
   * 根据退款记录获取关联订单
   */
  private async getOrderByRefund(refund: Refund): Promise<Order | null> {
    try {
      // 从退款记录中获取订单信息
      const refundEntity = await this.connection.rawConnection
        .getRepository('Refund')
        .findOne({
          where: { id: refund.id },
          relations: ['order'],
        });

      if (refundEntity?.order) {
        return refundEntity.order as Order;
      }

      // 如果关联查询失败，尝试通过订单号查找
      return await this.orderService.findOneByCode(
        RequestContext.empty(),
        refund.outRefundNo.replace('REF', '').split('_')[0],
      );
    } catch {
      return null;
    }
  }

  /**
   * 获取微信支付交易号
   */
  private async getWechatTransactionId(order: Order): Promise<string | null> {
    // 从订单支付记录中查找微信支付交易号
    for (const payment of order.payments) {
      if (payment.method === 'wechat-pay' && payment.metadata) {
        const txId = (payment.metadata as any)['transactionId'];
        if (txId) {
          return txId as string;
        }
      }
    }

    // 如果没有找到，尝试从微信支付查询
    try {
      const queryResult = await this.wechatPaySdk.queryOrder(order.code);
      if (queryResult.transactionId) {
        return queryResult.transactionId;
      }
    } catch {
      // 查询失败
    }

    return null;
  }
}
