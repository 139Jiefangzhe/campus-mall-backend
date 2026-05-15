/**
 * 模块：M7-微信小程序API
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 * 文件说明：Admin API Resolver
 * 功能：实现管理端的优惠券、积分规则等管理接口
 */

import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import {
  RequestContext,
  Ctx,
  Allow,
  Permission,
  ID,
  Transaction,
} from '@vendure/core';
import { CouponService } from '../services/coupon.service';
import { TransactionalConnection } from '@vendure/core';
import { Coupon, PointRule } from '../entities';
import { Repository } from 'typeorm';

/**
 * 创建优惠券输入参数
 */
interface CreateCouponInput {
  name: string;
  code: string;
  type: string;
  value: number;
  minOrderAmount?: number;
  scope: string;
  scopeTarget?: string;
  totalQuantity?: number;
  perUserLimit?: number;
  validFrom: Date;
  validTo: Date;
}

/**
 * 更新优惠券输入参数
 */
interface UpdateCouponInput {
  name?: string;
  type?: string;
  value?: number;
  minOrderAmount?: number;
  scope?: string;
  scopeTarget?: string;
  totalQuantity?: number;
  perUserLimit?: number;
  validFrom?: Date;
  validTo?: Date;
  isActive?: boolean;
}

/**
 * 创建积分规则输入参数
 */
interface CreatePointRuleInput {
  name: string;
  type: string;
  ratio: number;
  description?: string;
  dailyLimit?: number;
}

/**
 * 更新积分规则输入参数
 */
interface UpdatePointRuleInput {
  name?: string;
  type?: string;
  ratio?: number;
  description?: string;
  isActive?: boolean;
  dailyLimit?: number;
}

/**
 * Admin API 解析器
 * 处理管理端的优惠券和积分规则管理请求
 */
@Resolver()
export class WechatAdminResolver {
  constructor(
    private connection: TransactionalConnection,
  ) {}

  // ==================== 优惠券管理 ====================

  /**
   * 查询优惠券列表
   */
  @Query()
  @Allow(Permission.ReadCatalog)
  async couponsAdmin(
    @Ctx() ctx: RequestContext,
    @Args('skip') skip?: number,
    @Args('take') take?: number,
    @Args('isActive') isActive?: boolean,
  ) {
    const couponRepo = this.connection.rawConnection.getRepository(Coupon);
    const queryBuilder = couponRepo.createQueryBuilder('coupon');

    if (isActive !== undefined) {
      queryBuilder.where('coupon.isActive = :isActive', { isActive });
    }

    queryBuilder.skip(skip || 0).take(take || 20);
    queryBuilder.orderBy('coupon.createdAt', 'DESC');

    const [items, totalItems] = await queryBuilder.getManyAndCount();

    return { items, totalItems };
  }

  /**
   * 查询优惠券详情
   */
  @Query()
  @Allow(Permission.ReadCatalog)
  async couponAdmin(
    @Ctx() ctx: RequestContext,
    @Args('id') id: ID,
  ): Promise<Coupon | null> {
    const couponRepo = this.connection.rawConnection.getRepository(Coupon);
    return couponRepo.findOne({ where: { id: id as string } });
  }

  /**
   * 创建优惠券
   */
  @Mutation()
  @Allow(Permission.CreateCatalog)
  @Transaction()
  async createCoupon(
    @Ctx() ctx: RequestContext,
    @Args('input') input: CreateCouponInput,
  ): Promise<Coupon> {
    const couponRepo = this.connection.rawConnection.getRepository(Coupon);

    // 检查code是否已存在
    const existing = await couponRepo.findOne({ where: { code: input.code } });
    if (existing) {
      throw new Error(`优惠券码 ${input.code} 已存在`);
    }

    const coupon = couponRepo.create({
      name: input.name,
      code: input.code,
      type: input.type,
      value: input.value,
      minOrderAmount: input.minOrderAmount || 0,
      scope: input.scope,
      scopeTarget: input.scopeTarget || '',
      totalQuantity: input.totalQuantity ?? -1,
      perUserLimit: input.perUserLimit ?? 1,
      validFrom: new Date(input.validFrom),
      validTo: new Date(input.validTo),
      isActive: true,
      usedQuantity: 0,
    });

    return couponRepo.save(coupon);
  }

  /**
   * 更新优惠券
   */
  @Mutation()
  @Allow(Permission.UpdateCatalog)
  @Transaction()
  async updateCoupon(
    @Ctx() ctx: RequestContext,
    @Args('id') id: ID,
    @Args('input') input: UpdateCouponInput,
  ): Promise<Coupon> {
    const couponRepo = this.connection.rawConnection.getRepository(Coupon);

    const coupon = await couponRepo.findOne({ where: { id: id as string } });
    if (!coupon) {
      throw new Error(`优惠券 ${id} 不存在`);
    }

    // 更新字段
    Object.assign(coupon, {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.type !== undefined && { type: input.type }),
      ...(input.value !== undefined && { value: input.value }),
      ...(input.minOrderAmount !== undefined && { minOrderAmount: input.minOrderAmount }),
      ...(input.scope !== undefined && { scope: input.scope }),
      ...(input.scopeTarget !== undefined && { scopeTarget: input.scopeTarget }),
      ...(input.totalQuantity !== undefined && { totalQuantity: input.totalQuantity }),
      ...(input.perUserLimit !== undefined && { perUserLimit: input.perUserLimit }),
      ...(input.validFrom !== undefined && { validFrom: new Date(input.validFrom) }),
      ...(input.validTo !== undefined && { validTo: new Date(input.validTo) }),
      ...(input.isActive !== undefined && { isActive: input.isActive }),
    });

    return couponRepo.save(coupon);
  }

  /**
   * 删除优惠券
   */
  @Mutation()
  @Allow(Permission.DeleteCatalog)
  @Transaction()
  async deleteCoupon(
    @Ctx() ctx: RequestContext,
    @Args('id') id: ID,
  ): Promise<boolean> {
    const couponRepo = this.connection.rawConnection.getRepository(Coupon);
    const result = await couponRepo.delete(id as string);
    return result.affected ? result.affected > 0 : false;
  }

  /**
   * 切换优惠券启用状态
   */
  @Mutation()
  @Allow(Permission.UpdateCatalog)
  @Transaction()
  async toggleCouponActive(
    @Ctx() ctx: RequestContext,
    @Args('id') id: ID,
  ): Promise<Coupon> {
    const couponRepo = this.connection.rawConnection.getRepository(Coupon);

    const coupon = await couponRepo.findOne({ where: { id: id as string } });
    if (!coupon) {
      throw new Error(`优惠券 ${id} 不存在`);
    }

    coupon.isActive = !coupon.isActive;
    return couponRepo.save(coupon);
  }

  // ==================== 积分规则管理 ====================

  /**
   * 查询积分规则列表
   */
  @Query()
  @Allow(Permission.ReadCatalog)
  async pointRulesAdmin(@Ctx() ctx: RequestContext) {
    const pointRuleRepo = this.connection.rawConnection.getRepository(PointRule);
    const [items, totalItems] = await pointRuleRepo.findAndCount({
      order: { createdAt: 'DESC' },
    });
    return { items, totalItems };
  }

  /**
   * 查询积分规则详情
   */
  @Query()
  @Allow(Permission.ReadCatalog)
  async pointRuleAdmin(
    @Ctx() ctx: RequestContext,
    @Args('id') id: ID,
  ): Promise<PointRule | null> {
    const pointRuleRepo = this.connection.rawConnection.getRepository(PointRule);
    return pointRuleRepo.findOne({ where: { id: id as string } });
  }

  /**
   * 创建积分规则
   */
  @Mutation()
  @Allow(Permission.CreateCatalog)
  @Transaction()
  async createPointRule(
    @Ctx() ctx: RequestContext,
    @Args('input') input: CreatePointRuleInput,
  ): Promise<PointRule> {
    const pointRuleRepo = this.connection.rawConnection.getRepository(PointRule);

    const rule = pointRuleRepo.create({
      name: input.name,
      type: input.type,
      ratio: input.ratio,
      description: input.description || '',
      isActive: true,
      dailyLimit: input.dailyLimit || 0,
    });

    return pointRuleRepo.save(rule);
  }

  /**
   * 更新积分规则
   */
  @Mutation()
  @Allow(Permission.UpdateCatalog)
  @Transaction()
  async updatePointRule(
    @Ctx() ctx: RequestContext,
    @Args('id') id: ID,
    @Args('input') input: UpdatePointRuleInput,
  ): Promise<PointRule> {
    const pointRuleRepo = this.connection.rawConnection.getRepository(PointRule);

    const rule = await pointRuleRepo.findOne({ where: { id: id as string } });
    if (!rule) {
      throw new Error(`积分规则 ${id} 不存在`);
    }

    Object.assign(rule, {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.type !== undefined && { type: input.type }),
      ...(input.ratio !== undefined && { ratio: input.ratio }),
      ...(input.description !== undefined && { description: input.description }),
      ...(input.isActive !== undefined && { isActive: input.isActive }),
      ...(input.dailyLimit !== undefined && { dailyLimit: input.dailyLimit }),
    });

    return pointRuleRepo.save(rule);
  }

  /**
   * 删除积分规则
   */
  @Mutation()
  @Allow(Permission.DeleteCatalog)
  @Transaction()
  async deletePointRule(
    @Ctx() ctx: RequestContext,
    @Args('id') id: ID,
  ): Promise<boolean> {
    const pointRuleRepo = this.connection.rawConnection.getRepository(PointRule);
    const result = await pointRuleRepo.delete(id as string);
    return result.affected ? result.affected > 0 : false;
  }
}
