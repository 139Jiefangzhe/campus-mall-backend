/**
 * 模块：M6-支付集成
 * 文件：支付参数准备Resolver
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 *
 * 功能说明：
 * 提供GraphQL接口供小程序端获取JSAPI调起支付参数。
 * 小程序调用此接口获取参数后，使用 wx.requestPayment 调起支付。
 */

import { Resolver, Mutation, Args, Query } from '@nestjs/graphql';
import { Logger } from '@vendure/core';
import { Ctx, RequestContext, ID } from '@vendure/core';
import { PaymentPrepareService, PaymentPrepareResult } from '../services/payment-prepare.service';
import { RefundAdminService, RefundList } from '../services/refund-admin.service';
import { ListQueryOptions } from '@vendure/core';

@Resolver()
export class PaymentPrepareResolver {
  

  constructor(
    private readonly paymentPrepareService: PaymentPrepareService,
    private readonly refundAdminService: RefundAdminService,
  ) {}

  /**
   * 准备支付参数
   * 小程序端调用此接口获取调起支付所需参数
   *
   * @param ctx - 请求上下文（自动注入）
   * @param orderId - 订单ID
   * @returns JSAPI调起支付参数
   */
  @Mutation()
  async preparePayment(
    @Ctx() ctx: RequestContext,
    @Args('orderId') orderId: ID,
  ): Promise<PaymentPrepareResult> {
    Logger.log(`[PrepareResolver] 准备支付参数, 订单ID: ${orderId}`);
    return this.paymentPrepareService.preparePayment(ctx, orderId);
  }

  /**
   * 查询退款列表（Admin）
   *
   * @param ctx - 请求上下文
   * @param options - 查询选项
   * @returns 退款列表
   */
  @Query()
  async refunds(
    @Ctx() ctx: RequestContext,
    @Args('options') options: ListQueryOptions<any>,
  ): Promise<RefundList> {
    return this.refundAdminService.findRefunds(ctx, options);
  }
}
