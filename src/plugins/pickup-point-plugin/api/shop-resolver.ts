/**
 * ============================================================================
 * 模块名称: M5 自提点管理插件 - Shop API Resolver
 * 模块描述: 小程序端GraphQL解析器，处理自提点查询和最近推荐
 * 作者: Campus Mall Team
 * 创建日期: 2025-05-13
 * ============================================================================
 */

import { Args, Query, Resolver } from '@nestjs/graphql';
import { Ctx, RequestContext } from '@vendure/core';

import { PickupPointService } from '../services/pickup-point.service';
import { PickupPoint } from '../entities/pickup-point.entity';

@Resolver()
export class PickupPointShopResolver {
  constructor(private pickupPointService: PickupPointService) {}

  /**
   * ==========================================================================
   * Query: 查询可用自提点列表
   * ==========================================================================
   * 可按学校ID筛选，只返回启用状态的自提点
   */
  @Query()
  async pickupPoints(
    @Ctx() ctx: RequestContext,
    @Args('schoolId') schoolId?: string | null,
  ): Promise<PickupPoint[]> {
    return this.pickupPointService.findAllActive(ctx, schoolId ?? undefined);
  }

  /**
   * ==========================================================================
   * Query: 查找最近的自提点
   * ==========================================================================
   * 根据用户当前位置的经纬度，使用Haversine公式计算距离
   * 返回最近的自提点（包含距离信息）
   */
  @Query()
  async nearestPickupPoint(
    @Ctx() ctx: RequestContext,
    @Args('latitude') latitude: number,
    @Args('longitude') longitude: number,
  ): Promise<PickupPoint | null> {
    return this.pickupPointService.findNearest(ctx, latitude, longitude);
  }
}
