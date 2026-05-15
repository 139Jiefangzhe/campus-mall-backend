/**
 * ============================================================================
 * 模块名: M3 - Shop API Resolver
 * 作者: Campus Mall Team
 * 创建日期: 2025-01-15
 * 描述: 面向小程序端用户的GraphQL Resolver，处理订单取消和退款申请
 * ============================================================================
 */

import { Resolver, Mutation, Query, Args } from '@nestjs/graphql';
import { Ctx, Allow, RequestContext, OrderService, OrderState, UserInputError, ForbiddenError, Transaction, Logger, ID } from '@vendure/core';

import { RefundService, RefundResult } from '../services/refund.service';

/**
 * 取消订单输入参数
 */
interface CancelOrderInput {
    orderId: ID;
    reason?: string;
}

/**
 * 退款申请输入参数
 */
interface RefundInput {
    orderId: ID;
    reason: string;
    amount?: number;
}

/**
 * Shop API 订单配送Resolver
 * 处理用户端的订单操作
 */
@Resolver()
export class OrderDeliveryShopResolver {
    private readonly loggerContext = 'OrderDeliveryShopResolver';

    constructor(
        private orderService: OrderService,
        private refundService: RefundService,
    ) {}

    /**
     * 取消订单
     * 用户只能取消自己未支付的订单
     * @param ctx - 请求上下文（包含当前用户信息）
     * @param input - 取消订单输入参数
     * @returns 取消后的订单
     */
    @Transaction()
    @Mutation()
    @Allow() // 需要登录认证，具体权限由业务逻辑控制
    async cancelOrder(
        @Ctx() ctx: RequestContext,
        @Args('input') input: CancelOrderInput,
    ) {
        Logger.info(`用户取消订单 - 用户: ${ctx.activeUserId}, 订单: ${input.orderId}`, this.loggerContext);

        try {
            // 1. 查询订单
            const order = await this.orderService.findOne(ctx, input.orderId);
            if (!order) {
                throw new UserInputError('订单不存在');
            }

            // 2. 校验订单归属（只能取消自己的订单）
            if (order.customer?.id !== ctx.activeUserId) {
                throw new ForbiddenError('无权操作此订单');
            }

            // 3. 校验订单状态（只能取消未支付的订单）
            if (
                order.state !== OrderState.AddingItems &&
                order.state !== OrderState.ArrangingPayment
            ) {
                throw new UserInputError(
                    `订单当前状态为「${order.state}」，无法取消。只能取消未支付的订单。`,
                );
            }

            // 4. 执行取消
            const result = await this.orderService.cancelOrder(ctx, {
                orderId: input.orderId,
                reason: input.reason || '用户主动取消',
            });

            if (result?.__typename === 'Order') {
                Logger.info(`订单取消成功 - 订单: ${order.code}`, this.loggerContext);
                return result;
            }

            // 处理取消失败的情况
            const errorMessage =
                result?.__typename === 'OrderModificationError'
                    ? result.message
                    : '取消订单失败';
            throw new UserInputError(errorMessage);
        } catch (error) {
            Logger.error(
                `取消订单失败 - 订单ID: ${input.orderId}: ${(error as Error).message}`,
                this.loggerContext,
            );
            throw error;
        }
    }

    /**
     * 申请退款
     * 用户只能对已支付的自己的订单申请退款
     * @param ctx - 请求上下文
     * @param input - 退款申请输入参数
     * @returns 退款结果
     */
    @Transaction()
    @Mutation()
    @Allow() // 需要登录认证
    async applyRefund(
        @Ctx() ctx: RequestContext,
        @Args('input') input: RefundInput,
    ): Promise<RefundResult> {
        Logger.info(
            `用户申请退款 - 用户: ${ctx.activeUserId}, 订单: ${input.orderId}, 金额: ${input.amount || '全额'}`,
            this.loggerContext,
        );

        try {
            // 1. 查询订单
            const order = await this.orderService.findOne(ctx, input.orderId);
            if (!order) {
                throw new UserInputError('订单不存在');
            }

            // 2. 校验订单归属
            if (order.customer?.id !== ctx.activeUserId) {
                throw new ForbiddenError('无权操作此订单');
            }

            // 3. 校验订单是否已支付
            if (
                order.state !== OrderState.PaymentAuthorized &&
                order.state !== OrderState.PaymentSettled &&
                order.state !== OrderState.Fulfilled &&
                order.state !== OrderState.Shipped &&
                order.state !== OrderState.Delivered
            ) {
                throw new UserInputError(
                    `订单当前状态为「${order.state}」，不符合退款条件。`,
                );
            }

            // 4. 校验退款原因
            if (!input.reason || input.reason.trim().length < 5) {
                throw new UserInputError('退款原因至少需要5个字符');
            }

            // 5. 校验退款金额
            if (input.amount !== undefined && input.amount !== null) {
                if (input.amount <= 0) {
                    throw new UserInputError('退款金额必须大于0');
                }
                // TODO: 获取订单实际支付金额进行比较
                // if (input.amount > order.totalWithTax) {
                //     throw new UserInputError('退款金额不能大于订单金额');
                // }
            }

            // 6. 调用退款服务
            const result = await this.refundService.applyRefund(
                ctx,
                input.orderId,
                input.reason,
                input.amount,
            );

            Logger.info(
                `退款申请提交成功 - 订单: ${order.code}, 退款单号: ${result.outRefundNo}`,
                this.loggerContext,
            );

            return result;
        } catch (error) {
            Logger.error(
                `申请退款失败 - 订单ID: ${input.orderId}: ${(error as Error).message}`,
                this.loggerContext,
            );
            throw error;
        }
    }

    /**
     * 查询我的退款记录
     * @param ctx - 请求上下文
     * @returns 退款记录列表
     */
    @Query()
    @Allow()
    async myRefiefs(@Ctx() ctx: RequestContext) {
        Logger.info(`查询退款记录 - 用户: ${ctx.activeUserId}`, this.loggerContext);

        // TODO: 实际项目中应从数据库查询用户的退款记录
        // const refunds = await this.refundService.findByCustomerId(ctx.activeUserId);

        return [];
    }

    /**
     * 查询退款详情
     * @param ctx - 请求上下文
     * @param refundId - 退款ID
     * @returns 退款详情
     */
    @Query()
    @Allow()
    async refundDetail(
        @Ctx() ctx: RequestContext,
        @Args('refundId') refundId: ID,
    ) {
        Logger.info(`查询退款详情 - 用户: ${ctx.activeUserId}, 退款: ${refundId}`, this.loggerContext);

        // TODO: 实际项目中应查询数据库并校验退款归属

        return null;
    }
}
