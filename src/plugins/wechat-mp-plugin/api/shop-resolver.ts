/**
 * 模块：M7-微信小程序API
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 * 文件说明：Shop API Resolver
 * 功能：实现所有Shop端GraphQL查询和变更的解析器
 */

import { Resolver, Query, Mutation, Args, Context } from '@nestjs/graphql';
import {
  RequestContext,
  Ctx,
  Allow,
  Permission,
  ID,
  Order,
} from '@vendure/core';
import { WechatAuthService } from '../services/wechat-auth.service';
import { CartService } from '../services/cart.service';
import { OrderShopService } from '../services/order-shop.service';
import { CouponService } from '../services/coupon.service';
import { PointService } from '../services/point.service';
import {
  WechatLoginResult,
  CreateShopOrderInput,
  OrderListOptions,
  CouponStatusFilter,
  PointInfo,
  PaginatedList,
} from '../types';
import { CustomerCoupon, Coupon, PointRecord } from '../entities';

/**
 * Shop API 解析器
 * 处理所有微信小程序端的GraphQL请求
 */
@Resolver()
export class WechatShopResolver {
  constructor(
    private wechatAuthService: WechatAuthService,
    private cartService: CartService,
    private orderShopService: OrderShopService,
    private couponService: CouponService,
    private pointService: PointService,
  ) {}

  // ==================== 微信登录 ====================

  /**
   * 微信小程序登录
   * @param code - 小程序登录获取的code
   * @returns 登录结果
   */
  @Mutation()
  async wechatLogin(@Args('code') code: string): Promise<WechatLoginResult> {
    return this.wechatAuthService.wechatLogin(code);
  }

  /**
   * 刷新微信登录Token
   * @param refreshToken - 刷新令牌
   * @returns 新的登录结果
   */
  @Mutation()
  async wechatLoginRefresh(
    @Args('refreshToken') refreshToken: string,
  ): Promise<WechatLoginResult> {
    return this.wechatAuthService.refreshToken(refreshToken);
  }

  // ==================== 购物车 ====================

  /**
   * 切换购物车商品选中状态
   * @param ctx - 请求上下文
   * @param lineId - 订单行ID
   * @param selected - 是否选中
   * @returns 更新后的购物车订单
   */
  @Mutation()
  async toggleCartItemSelection(
    @Ctx() ctx: RequestContext,
    @Args('lineId') lineId: ID,
    @Args('selected') selected: boolean,
  ): Promise<Order> {
    return this.cartService.toggleCartItemSelection(ctx, lineId, selected);
  }

  /**
   * 全选/取消全选购物车
   * @param ctx - 请求上下文
   * @param selected - 是否全选
   * @returns 更新后的购物车订单
   */
  @Mutation()
  async toggleCartAllSelection(
    @Ctx() ctx: RequestContext,
    @Args('selected') selected: boolean,
  ): Promise<Order> {
    return this.cartService.toggleCartAllSelection(ctx, selected);
  }

  // ==================== 订单 ====================

  /**
   * 创建小程序订单
   * @param ctx - 请求上下文
   * @param input - 创建订单参数
   * @returns 创建的订单
   */
  @Mutation()
  async createShopOrder(
    @Ctx() ctx: RequestContext,
    @Args('input') input: CreateShopOrderInput,
  ): Promise<Order> {
    return this.orderShopService.createOrder(ctx, input);
  }

  /**
   * 取消订单
   * @param ctx - 请求上下文
   * @param orderId - 订单ID
   * @returns 取消后的订单
   */
  @Mutation()
  async cancelShopOrder(
    @Ctx() ctx: RequestContext,
    @Args('orderId') orderId: ID,
  ): Promise<Order> {
    return this.orderShopService.cancelOrder(ctx, orderId);
  }

  /**
   * 确认收货
   * @param ctx - 请求上下文
   * @param orderId - 订单ID
   * @returns 更新后的订单
   */
  @Mutation()
  async confirmReceipt(
    @Ctx() ctx: RequestContext,
    @Args('orderId') orderId: ID,
  ): Promise<Order> {
    return this.orderShopService.confirmReceipt(ctx, orderId);
  }

  /**
   * 查询当前用户的订单列表
   * @param ctx - 请求上下文
   * @param skip - 跳过条数
   * @param take - 获取条数
   * @param status - 状态筛选
   * @returns 分页订单列表
   */
  @Query()
  async myOrders(
    @Ctx() ctx: RequestContext,
    @Args('skip') skip?: number,
    @Args('take') take?: number,
    @Args('status') status?: string,
  ): Promise<PaginatedList<Order>> {
    const options: OrderListOptions = {
      skip: skip || 0,
      take: take || 20,
      status,
    };
    return this.orderShopService.findOrders(ctx, options);
  }

  /**
   * 查询订单详情
   * @param ctx - 请求上下文
   * @param code - 订单编码
   * @returns 订单详情
   */
  @Query()
  async orderByCode(
    @Ctx() ctx: RequestContext,
    @Args('code') code: string,
  ): Promise<Order> {
    return this.orderShopService.findOrderByCode(ctx, code);
  }

  // ==================== 优惠券 ====================

  /**
   * 查询我的优惠券
   * @param ctx - 请求上下文
   * @param status - 状态筛选
   * @returns 用户优惠券列表
   */
  @Query()
  async myCoupons(
    @Ctx() ctx: RequestContext,
    @Args('status') status?: CouponStatusFilter,
  ): Promise<CustomerCoupon[]> {
    return this.couponService.findMyCoupons(ctx, status);
  }

  /**
   * 查询可用优惠券
   * @param ctx - 请求上下文
   * @param orderTotal - 订单金额（分）
   * @returns 可用优惠券列表
   */
  @Query()
  async availableCoupons(
    @Ctx() ctx: RequestContext,
    @Args('orderTotal') orderTotal?: number,
  ): Promise<Coupon[]> {
    return this.couponService.findAvailableCoupons(ctx, orderTotal);
  }

  /**
   * 领取优惠券
   * @param ctx - 请求上下文
   * @param couponId - 优惠券ID
   * @returns 领取的用户优惠券
   */
  @Mutation()
  async claimCoupon(
    @Ctx() ctx: RequestContext,
    @Args('couponId') couponId: ID,
  ): Promise<CustomerCoupon> {
    return this.couponService.claimCoupon(ctx, couponId);
  }

  // ==================== 积分 ====================

  /**
   * 查询我的积分信息
   * @param ctx - 请求上下文
   * @returns 积分信息
   */
  @Query()
  async myPoints(@Ctx() ctx: RequestContext): Promise<PointInfo> {
    return this.pointService.getPointInfo(ctx);
  }

  /**
   * 查询积分明细
   * @param ctx - 请求上下文
   * @param skip - 跳过条数
   * @param take - 获取条数
   * @returns 积分记录列表
   */
  @Query()
  async pointRecords(
    @Ctx() ctx: RequestContext,
    @Args('skip') skip?: number,
    @Args('take') take?: number,
  ): Promise<PointRecord[]> {
    const result = await this.pointService.findPointRecords(ctx, {
      skip,
      take,
    });
    return result.items;
  }

  /**
   * 积分兑换抵扣
   * @param ctx - 请求上下文
   * @param orderId - 订单ID
   * @param points - 积分数量
   * @returns 更新后的订单
   */
  @Mutation()
  async exchangePoints(
    @Ctx() ctx: RequestContext,
    @Args('orderId') orderId: ID,
    @Args('points') points: number,
  ): Promise<Order> {
    return this.pointService.exchangePoints(ctx, orderId, points);
  }
}
