/**
 * 模块：M7-微信小程序API
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 * 文件说明：优惠券服务
 * 功能：查询可用优惠券、我的优惠券、领取优惠券、验证和使用优惠券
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
} from '@vendure/core';
import { Repository, LessThan, MoreThan } from 'typeorm';
import { Coupon, CustomerCoupon } from '../entities';
import { CouponStatus, CouponType, CouponStatusFilter } from '../types';

/**
 * 优惠券服务
 * 处理优惠券的查询、领取、验证和使用
 */
@Injectable()
export class CouponService {
  private readonly loggerContext = 'CouponService';

  constructor(
    private connection: TransactionalConnection,
    private orderService: OrderService,
  ) {}

  /**
   * 查询当前用户可用的优惠券列表
   * @param ctx - 请求上下文
   * @param orderTotal - 订单金额(分)，用于筛选满足最低消费条件的券
   * @returns 可用优惠券列表
   */
  async findAvailableCoupons(
    ctx: RequestContext,
    orderTotal?: number,
  ): Promise<Coupon[]> {
    try {
      const couponRepo = this.connection.rawConnection.getRepository(Coupon);
      const now = new Date();

      // 构建查询条件：未过期、已启用、还有剩余数量
      const queryBuilder = couponRepo
        .createQueryBuilder('coupon')
        .where('coupon.isActive = :isActive', { isActive: true })
        .andWhere('coupon.validFrom <= :now', { now })
        .andWhere('coupon.validTo >= :now', { now })
        .orderBy('coupon.validTo', 'ASC');

      // 筛选可领取的券（totalQuantity > usedQuantity 或为-1不限量）
      queryBuilder.andWhere(
        '(coupon.totalQuantity = -1 OR coupon.usedQuantity < coupon.totalQuantity)',
      );

      // 如果提供了订单金额，筛选满足最低消费条件的券
      if (orderTotal !== undefined && orderTotal > 0) {
        queryBuilder.andWhere('coupon.minOrderAmount <= :orderTotal', { orderTotal });
      }

      const coupons = await queryBuilder.getMany();

      Logger.debug(`查询可用优惠券: count=${coupons.length}`, 'CouponService');
      return coupons;
    } catch (error) {
      Logger.error(`查询可用优惠券失败: ${error.message}`, 'CouponService');
      throw new Error('查询可用优惠券失败');
    }
  }

  /**
   * 查询当前用户的优惠券
   * @param ctx - 请求上下文
   * @param statusFilter - 状态筛选
   * @returns 用户优惠券列表
   */
  async findMyCoupons(
    ctx: RequestContext,
    statusFilter?: CouponStatusFilter,
  ): Promise<CustomerCoupon[]> {
    try {
      const customerId = ctx.activeUserId;
      if (!customerId) {
        return [];
      }

      const customerCouponRepo = this.connection.rawConnection.getRepository(CustomerCoupon);
      const queryBuilder = customerCouponRepo
        .createQueryBuilder('customerCoupon')
        .leftJoinAndSelect('customerCoupon.coupon', 'coupon')
        .where('customerCoupon.customerId = :customerId', { customerId: customerId.toString() });

      // 根据状态筛选
      if (statusFilter) {
        switch (statusFilter) {
          case CouponStatusFilter.UNUSED:
            queryBuilder.andWhere('customerCoupon.status = :status', {
              status: CouponStatus.UNUSED,
            });
            // 排除已过期的
            queryBuilder.andWhere('customerCoupon.validTo >= :now', { now: new Date() });
            break;
          case CouponStatusFilter.USED:
            queryBuilder.andWhere('customerCoupon.status = :status', {
              status: CouponStatus.USED,
            });
            break;
          case CouponStatusFilter.EXPIRED:
            // 已过期包括状态为expired或unused但已过期的
            queryBuilder.andWhere(
              `(customerCoupon.status = :expiredStatus OR (customerCoupon.status = :unusedStatus AND customerCoupon.validTo < :now))`,
              {
                expiredStatus: CouponStatus.EXPIRED,
                unusedStatus: CouponStatus.UNUSED,
                now: new Date(),
              },
            );
            break;
        }
      }

      queryBuilder.orderBy('customerCoupon.validTo', 'ASC');

      const customerCoupons = await queryBuilder.getMany();

      Logger.debug(`查询我的优惠券: customer=${customerId}, count=${customerCoupons.length}`, 'CouponService');
      return customerCoupons;
    } catch (error) {
      Logger.error(`查询我的优惠券失败: ${error.message}`, 'CouponService');
      throw new Error('查询我的优惠券失败');
    }
  }

  /**
   * 领取优惠券
   * @param ctx - 请求上下文
   * @param couponId - 优惠券ID
   * @returns 领取的用户优惠券
   */
  async claimCoupon(ctx: RequestContext, couponId: ID): Promise<CustomerCoupon> {
    try {
      const customerId = ctx.activeUserId;
      if (!customerId) {
        throw new UserInputError('请先登录');
      }

      const couponRepo = this.connection.rawConnection.getRepository(Coupon);
      const customerCouponRepo = this.connection.rawConnection.getRepository(CustomerCoupon);

      // 1. 检查优惠券是否存在且有效
      const coupon = await couponRepo.findOne({
        where: { id: couponId as string },
      });

      if (!coupon) {
        throw new UserInputError('优惠券不存在');
      }

      if (!coupon.isActive) {
        throw new UserInputError('该优惠券未启用');
      }

      const now = new Date();
      if (coupon.validFrom > now || coupon.validTo < now) {
        throw new UserInputError('该优惠券不在有效期内');
      }

      // 2. 检查库存
      if (coupon.totalQuantity !== -1 && coupon.usedQuantity >= coupon.totalQuantity) {
        throw new UserInputError('该优惠券已被领完');
      }

      // 3. 检查用户领取限制
      if (coupon.perUserLimit > 0) {
        const claimedCount = await customerCouponRepo.count({
          where: {
            customerId: customerId.toString() as any,
            couponId: couponId as any,
          },
        });

        if (claimedCount >= coupon.perUserLimit) {
          throw new UserInputError(`每人限领${coupon.perUserLimit}张`);
        }
      }

      // 4. 检查是否已领取过同批次未使用的券
      const existingUnused = await customerCouponRepo.findOne({
        where: {
          customerId: customerId.toString() as any,
          couponId: couponId as any,
          status: CouponStatus.UNUSED as any,
        },
      });

      if (existingUnused) {
        throw new UserInputError('您已领取过该优惠券，请先使用后再领取');
      }

      // 5. 创建用户优惠券记录
      const customerCoupon = customerCouponRepo.create({
        customerId: customerId.toString() as any,
        couponId: couponId as any,
        status: CouponStatus.UNUSED,
        claimedAt: now,
        validFrom: coupon.validFrom,
        validTo: coupon.validTo,
        orderId: null,
        usedAt: null,
      });

      const saved = await customerCouponRepo.save(customerCoupon);

      // 6. 增加优惠券已使用数量（这里指被领取）
      coupon.usedQuantity += 1;
      await couponRepo.save(coupon);

      Logger.log(
        `用户领取优惠券成功: customer=${customerId}, couponId=${couponId}`,
        'CouponService',
      );

      return saved;
    } catch (error) {
      if (error instanceof UserInputError) {
        throw error;
      }
      Logger.error(`领取优惠券失败: ${error.message}`, 'CouponService');
      throw new Error('领取优惠券失败');
    }
  }

  /**
   * 验证优惠券是否可用
   * @param ctx - 请求上下文
   * @param couponCode - 优惠券码
   * @param orderTotal - 订单金额(分)
   * @returns 是否可用
   */
  async validateCoupon(
    ctx: RequestContext,
    couponCode: string,
    orderTotal: number,
  ): Promise<boolean> {
    try {
      const customerId = ctx.activeUserId;
      if (!customerId) {
        return false;
      }

      const couponRepo = this.connection.rawConnection.getRepository(Coupon);
      const customerCouponRepo = this.connection.rawConnection.getRepository(CustomerCoupon);

      // 1. 查找优惠券
      const coupon = await couponRepo.findOne({
        where: { code: couponCode },
      });

      if (!coupon || !coupon.isActive) {
        return false;
      }

      // 2. 检查有效期
      const now = new Date();
      if (coupon.validFrom > now || coupon.validTo < now) {
        return false;
      }

      // 3. 检查最低消费
      if (orderTotal < coupon.minOrderAmount) {
        return false;
      }

      // 4. 检查用户是否已领取且未使用
      const customerCoupon = await customerCouponRepo.findOne({
        where: {
          customerId: customerId.toString() as any,
          couponId: coupon.id as any,
          status: CouponStatus.UNUSED as any,
        },
      });

      // 如果用户没领过，但券是公开可领的，也视为可用
      // 如果用户领过，必须是未使用状态
      if (customerCoupon && customerCoupon.status !== CouponStatus.UNUSED) {
        return false;
      }

      // 5. 检查库存
      if (coupon.totalQuantity !== -1 && coupon.usedQuantity >= coupon.totalQuantity) {
        return false;
      }

      return true;
    } catch (error) {
      Logger.error(`验证优惠券失败: ${error.message}`, 'CouponService');
      return false;
    }
  }

  /**
   * 应用优惠券到订单
   * @param ctx - 请求上下文
   * @param orderId - 订单ID
   * @param couponCode - 优惠券码
   * @returns 更新后的订单
   */
  async applyCoupon(ctx: RequestContext, orderId: ID, couponCode: string): Promise<Order> {
    try {
      // 1. 先验证优惠券
      const order = await this.orderService.findOne(ctx, orderId);
      if (!order) {
        throw new UserInputError('订单不存在');
      }

      const isValid = await this.validateCoupon(ctx, couponCode, order.subTotalWithTax);
      if (!isValid) {
        throw new UserInputError('优惠券无效或不满足使用条件');
      }

      // 2. 使用Vendure的applyCouponCode应用优惠券
      const result = await this.orderService.applyCouponCode(ctx, orderId, couponCode);

      // 3. 更新用户优惠券状态
      await this.markCouponAsUsed(ctx, couponCode, orderId);

      Logger.log(`优惠券应用成功: orderId=${orderId}, couponCode=${couponCode}`, 'CouponService');
      return result as Order;
    } catch (error) {
      if (error instanceof UserInputError) {
        throw error;
      }
      Logger.error(`应用优惠券失败: ${error.message}`, 'CouponService');
      throw new Error('应用优惠券失败');
    }
  }

  /**
   * 计算优惠券优惠金额
   * @param coupon - 优惠券
   * @param orderTotal - 订单金额(分)
   * @returns 优惠金额(分)
   */
  calculateDiscount(coupon: Coupon, orderTotal: number): number {
    switch (coupon.type) {
      case CouponType.FULL_REDUCTION:
        // 满减：直接减去优惠金额
        return Math.min(coupon.value, orderTotal);

      case CouponType.DISCOUNT:
        // 折扣：按比例计算（如90表示9折，减10%）
        const discountRate = (100 - coupon.value) / 100;
        return Math.floor(orderTotal * discountRate);

      default:
        return 0;
    }
  }

  // ==================== 私有方法 ====================

  /**
   * 标记优惠券为已使用
   * @param ctx - 请求上下文
   * @param couponCode - 优惠券码
   * @param orderId - 订单ID
   */
  private async markCouponAsUsed(
    ctx: RequestContext,
    couponCode: string,
    orderId: ID,
  ): Promise<void> {
    try {
      const couponRepo = this.connection.rawConnection.getRepository(Coupon);
      const customerCouponRepo = this.connection.rawConnection.getRepository(CustomerCoupon);

      // 查找优惠券
      const coupon = await couponRepo.findOne({ where: { code: couponCode } });
      if (!coupon) return;

      // 查找用户优惠券记录并更新
      const customerCoupon = await customerCouponRepo.findOne({
        where: {
          customerId: ctx.activeUserId!.toString() as any,
          couponId: coupon.id as any,
          status: CouponStatus.UNUSED as any,
        },
      });

      if (customerCoupon) {
        customerCoupon.status = CouponStatus.USED;
        customerCoupon.usedAt = new Date();
        customerCoupon.orderId = orderId as any;
        await customerCouponRepo.save(customerCoupon);
      }
    } catch (error) {
      Logger.error(`标记优惠券已使用失败: ${error.message}`, 'CouponService');
    }
  }
}
