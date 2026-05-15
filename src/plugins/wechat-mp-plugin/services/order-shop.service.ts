/**
 * 模块：M7-微信小程序API
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 * 文件说明：订单服务（Shop端）
 * 功能：创建订单（含配送方式和学生选择）、查询订单列表/详情、取消订单
 */

import { Injectable } from '@nestjs/common';
import {
  RequestContext,
  OrderService,
  Order,
  ID,
  Logger,
  TransactionalConnection,
  UserInputError,
  IllegalOperationError,
} from '@vendure/core';
import { Repository, In } from 'typeorm';
import { CreateShopOrderInput, OrderListOptions, PaginatedList } from '../types';
import { WechatMessageService } from './wechat-message.service';

/**
 * 订单服务 - Shop端
 * 处理小程序用户的订单相关操作
 */
@Injectable()
export class OrderShopService {
  private readonly loggerContext = 'OrderShopService';

  constructor(
    private orderService: OrderService,
    private connection: TransactionalConnection,
    private messageService: WechatMessageService,
  ) {}

  /**
   * 创建订单（从小程序购物车）
   * 支持选择学生、配送方式、自提点、优惠券
   * @param ctx - 请求上下文
   * @param input - 创建订单参数
   * @returns 创建的订单
   */
  async createOrder(ctx: RequestContext, input: CreateShopOrderInput): Promise<Order> {
    try {
      // 1. 获取当前购物车（活跃订单）
      const activeOrder = await this.orderService.getActiveOrderFor(ctx, null as any, null as any);
      if (!activeOrder || activeOrder.lines.length === 0) {
        throw new UserInputError('购物车为空，无法创建订单');
      }

      Logger.log(
        `开始创建订单: customer=${ctx.activeUserId}, deliveryType=${input.deliveryType}`,
        'OrderShopService',
      );

      // 2. 设置订单自定义字段（学生、配送方式等信息）
      const customFields: Record<string, any> = {
        deliveryType: input.deliveryType,
        ...(input.studentId && { studentId: input.studentId }),
        ...(input.pickupPointId && { pickupPointId: input.pickupPointId }),
        ...(input.deliveryTimeSlot && { deliveryTimeSlot: input.deliveryTimeSlot }),
        ...(input.note && { note: input.note }),
      };

      // 根据配送类型设置必要的字段
      if (input.deliveryType === 'pickup') {
        // 自提方式：生成自提码
        const pickupCode = this.generatePickupCode();
        customFields.pickupCode = pickupCode;
        customFields.pickupPointId = input.pickupPointId;

        Logger.debug(`生成自提码: ${pickupCode}`, 'OrderShopService');
      }

      // 3. 将购物车转换为正式订单
      // 先更新订单的自定义字段
      const orderRepo = this.connection.rawConnection.getRepository(Order);
      const orderToUpdate = await orderRepo.findOne({
        where: { id: activeOrder.id as string },
        relations: ['lines', 'lines.productVariant', 'customer'],
      });

      if (!orderToUpdate) {
        throw new Error('订单不存在');
      }

      // 4. 如果有优惠券，先应用优惠券
      if (input.couponCode) {
        try {
          await this.orderService.applyCouponCode(ctx, activeOrder.id, input.couponCode);
          Logger.log(`应用优惠券: ${input.couponCode}`, 'OrderShopService');
        } catch (couponError) {
          Logger.warn(`优惠券应用失败: ${couponError.message}`, 'OrderShopService');
          // 优惠券失败不影响订单创建，继续
        }
      }

      // 5. 转换订单状态为已下单（ ArrangingPayment 或类似状态）
      // Vendure中：从AddingItems -> ArrangingPayment
      let updatedOrder: Order;

      // 设置运费（根据配送方式）
      if (input.deliveryType === 'home_delivery') {
        // 送货上门可能有额外运费
        customFields.deliveryFee = 500; // 5元
      } else if (input.deliveryType === 'pickup') {
        // 自提免运费
        customFields.deliveryFee = 0;
      }

      // 6. 保存自定义字段到订单
      (orderToUpdate as any).customFields = {
        ...((orderToUpdate as any).customFields || {}),
        ...customFields,
      };
      await orderRepo.save(orderToUpdate);

      // 7. 触发订单状态转换
      updatedOrder = (await this.orderService.transitionToState(
        ctx,
        activeOrder.id,
        'ArrangingPayment',
      )) as Order;

      Logger.log(
        `订单创建成功: orderCode=${updatedOrder.code}, total=${updatedOrder.totalWithTax}`,
        'OrderShopService',
      );

      return updatedOrder;
    } catch (error) {
      Logger.error(`创建订单失败: ${error.message}`, error.stack, 'OrderShopService');
      throw error;
    }
  }

  /**
   * 查询当前用户的订单列表
   * @param ctx - 请求上下文
   * @param options - 查询选项
   * @returns 分页订单列表
   */
  async findOrders(
    ctx: RequestContext,
    options: OrderListOptions = {},
  ): Promise<PaginatedList<Order>> {
    try {
      const { skip = 0, take = 20, status, sort = { createdAt: 'DESC' } } = options;

      // 获取当前用户关联的Customer
      const customerId = ctx.activeUserId;
      if (!customerId) {
        return { items: [], totalItems: 0 };
      }

      // 查询订单
      const orderRepo = this.connection.rawConnection.getRepository(Order);

      const queryBuilder = orderRepo
        .createQueryBuilder('order')
        .leftJoinAndSelect('order.lines', 'lines')
        .leftJoinAndSelect('lines.productVariant', 'productVariant')
        .leftJoinAndSelect('productVariant.product', 'product')
        .leftJoinAndSelect('productVariant.featuredAsset', 'featuredAsset')
        .leftJoinAndSelect('order.shippingLines', 'shippingLines')
        .leftJoinAndSelect('order.payments', 'payments')
        .leftJoinAndSelect('order.customer', 'customer')
        .where('customer.id = :customerId', { customerId: customerId.toString() })
        .skip(skip)
        .take(take);

      // 如果指定了状态筛选
      if (status) {
        queryBuilder.andWhere('order.state = :state', { state: status });
      }

      // 排序
      const [sortField, sortOrder] = Object.entries(sort)[0] || ['createdAt', 'DESC'];
      queryBuilder.orderBy(`order.${sortField}`, sortOrder);

      const [items, totalItems] = await queryBuilder.getManyAndCount();

      Logger.debug(`查询订单列表: customer=${customerId}, count=${items.length}`, 'OrderShopService');

      return {
        items,
        totalItems,
      };
    } catch (error) {
      Logger.error(`查询订单列表失败: ${error.message}`, 'OrderShopService');
      throw new Error('查询订单列表失败');
    }
  }

  /**
   * 根据订单编码查询订单详情
   * @param ctx - 请求上下文
   * @param code - 订单编码
   * @returns 订单详情
   */
  async findOrderByCode(ctx: RequestContext, code: string): Promise<Order> {
    try {
      const orderRepo = this.connection.rawConnection.getRepository(Order);

      const order = await orderRepo
        .createQueryBuilder('order')
        .leftJoinAndSelect('order.lines', 'lines')
        .leftJoinAndSelect('lines.productVariant', 'productVariant')
        .leftJoinAndSelect('productVariant.product', 'product')
        .leftJoinAndSelect('productVariant.featuredAsset', 'featuredAsset')
        .leftJoinAndSelect('productVariant.assets', 'assets')
        .leftJoinAndSelect('order.shippingLines', 'shippingLines')
        .leftJoinAndSelect('shippingLines.shippingMethod', 'shippingMethod')
        .leftJoinAndSelect('order.payments', 'payments')
        .leftJoinAndSelect('order.fulfillments', 'fulfillments')
        .leftJoinAndSelect('order.customer', 'customer')
        .leftJoinAndSelect('order.discounts', 'discounts')
        .where('order.code = :code', { code })
        .getOne();

      if (!order) {
        throw new UserInputError(`订单不存在: ${code}`);
      }

      // 权限检查：只能查看自己的订单
      if (order.customer && order.customer.id !== ctx.activeUserId) {
        throw new UserInputError('无权查看此订单');
      }

      return order;
    } catch (error) {
      if (error instanceof UserInputError) {
        throw error;
      }
      Logger.error(`查询订单详情失败: ${error.message}`, 'OrderShopService');
      throw new Error('查询订单详情失败');
    }
  }

  /**
   * 取消订单
   * 只能取消未支付或特定状态的订单
   * @param ctx - 请求上下文
   * @param orderId - 订单ID
   * @returns 取消后的订单
   */
  async cancelOrder(ctx: RequestContext, orderId: ID): Promise<Order> {
    try {
      // 1. 先查询订单
      const order = await this.orderService.findOne(ctx, orderId);
      if (!order) {
        throw new UserInputError(`订单不存在: ${orderId}`);
      }

      // 2. 权限检查
      if (order.customer && order.customer.id !== ctx.activeUserId) {
        throw new UserInputError('无权操作此订单');
      }

      // 3. 检查订单是否可取消
      // 只有AddingItems和ArrangingPayment状态的订单可以取消
      const cancelableStates = ['AddingItems', 'ArrangingPayment', 'PaymentAuthorized'];
      if (!cancelableStates.includes(order.state)) {
        throw new IllegalOperationError(`当前订单状态(${order.state})不允许取消`);
      }

      // 4. 执行取消操作
      // 如果已支付，需要退款
      if (order.state === 'PaymentAuthorized' || order.state === 'PaymentSettled') {
        // 已支付订单取消需要走退款流程
        Logger.log(`订单已支付，取消时需退款: orderId=${orderId}`, 'OrderShopService');
        // 退款逻辑由支付插件处理
      }

      // 状态转换为Cancelled
      const cancelledOrder = (await this.orderService.transitionToState(
        ctx,
        orderId,
        'Cancelled',
      )) as Order;

      // 5. 发送取消通知
      if (order.customer) {
        await this.messageService.sendOrderStatusNotification(order.customer, cancelledOrder);
      }

      Logger.log(`订单取消成功: orderId=${orderId}, code=${order.code}`, 'OrderShopService');

      return cancelledOrder;
    } catch (error) {
      Logger.error(`取消订单失败: ${error.message}`, 'OrderShopService');
      throw error;
    }
  }

  /**
   * 确认收货
   * @param ctx - 请求上下文
   * @param orderId - 订单ID
   * @returns 更新后的订单
   */
  async confirmReceipt(ctx: RequestContext, orderId: ID): Promise<Order> {
    try {
      const order = await this.orderService.findOne(ctx, orderId);
      if (!order) {
        throw new UserInputError(`订单不存在: ${orderId}`);
      }

      // 权限检查
      if (order.customer && order.customer.id !== ctx.activeUserId) {
        throw new UserInputError('无权操作此订单');
      }

      // 只有已发货(Dispatched)的订单可以确认收货
      if (order.state !== 'Dispatched') {
        throw new IllegalOperationError('当前订单状态不允许确认收货');
      }

      // 转换到已完成状态
      const completedOrder = (await this.orderService.transitionToState(
        ctx,
        orderId,
        'Delivered',
      )) as Order;

      Logger.log(`确认收货成功: orderId=${orderId}`, 'OrderShopService');
      return completedOrder;
    } catch (error) {
      Logger.error(`确认收货失败: ${error.message}`, 'OrderShopService');
      throw error;
    }
  }

  // ==================== 私有方法 ====================

  /**
   * 生成6位随机自提码
   * @returns 6位大写字母数字组合
   */
  private generatePickupCode(): string {
    // 生成6位随机码（字母+数字）
    const chars = 'ABCDEFGHIJKLMNPQRSTUVWXYZ123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }
}
