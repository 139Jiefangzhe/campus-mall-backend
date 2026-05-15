/**
 * ============================================================================
 * 模块名称: M5 自提点管理插件 - Admin API Resolver
 * 模块描述: 管理后台GraphQL解析器，提供自提点CRUD和状态切换
 * 作者: Campus Mall Team
 * 创建日期: 2025-05-13
 * ============================================================================
 */

import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import {
  Ctx,
  RequestContext,
  ID,
  Permission,
  Allow,
  Transaction,
  Logger,
  PaginatedList,
} from '@vendure/core';

import {
  PickupPointService,
  CreatePickupPointInput,
  UpdatePickupPointInput,
} from '../services/pickup-point.service';
import { PickupPoint } from '../entities/pickup-point.entity';

/**
 * Admin 列表查询选项接口
 */
interface PickupPointListOptions {
  skip?: number | null;
  take?: number | null;
  filter?: any;
  sort?: any;
}

/**
 * 删除响应类型
 */
interface DeletionResponse {
  result: 'DELETED' | 'NOT_DELETED';
  message?: string;
}

@Resolver()
export class PickupPointAdminResolver {
  private readonly loggerContext = 'PickupPointAdminResolver';

  constructor(private pickupPointService: PickupPointService) {}

  // ==========================================================================
  // Query 查询操作
  // ==========================================================================

  /**
   * 查询自提点列表（支持分页、筛选、排序）
   * 需要 SuperAdmin 或 ReadSettings 权限
   */
  @Query()
  @Allow(Permission.SuperAdmin)
  @Allow(Permission.ReadSettings)
  async pickupPointsAdmin(
    @Ctx() ctx: RequestContext,
    @Args('options') options?: PickupPointListOptions | null,
  ): Promise<PaginatedList<PickupPoint>> {
    try {
      const listOptions = {
        skip: options?.skip ?? undefined,
        take: options?.take ?? undefined,
        filter: options?.filter ?? undefined,
        sort: options?.sort ?? undefined,
      };

      return this.pickupPointService.findAll(ctx, listOptions);
    } catch (error) {
      Logger.error(`Admin查询自提点列表失败: ${error.message}`, this.loggerContext);
      throw error;
    }
  }

  /**
   * 根据ID查询自提点详情
   * 需要 SuperAdmin 或 ReadSettings 权限
   */
  @Query()
  @Allow(Permission.SuperAdmin)
  @Allow(Permission.ReadSettings)
  async pickupPointAdmin(
    @Ctx() ctx: RequestContext,
    @Args('id') id: ID,
  ): Promise<PickupPoint | null> {
    return this.pickupPointService.findOne(ctx, id);
  }

  // ==========================================================================
  // Mutation 变更操作
  // ==========================================================================

  /**
   * Admin：创建自提点
   * 需要 SuperAdmin 权限
   */
  @Mutation()
  @Allow(Permission.SuperAdmin)
  @Transaction()
  async createPickupPoint(
    @Ctx() ctx: RequestContext,
    @Args('input') input: CreatePickupPointInput,
  ): Promise<PickupPoint> {
    Logger.info(`Admin创建自提点: ${input.name}`, this.loggerContext);
    return this.pickupPointService.createPickupPoint(ctx, input);
  }

  /**
   * Admin：更新自提点
   * 需要 SuperAdmin 权限
   */
  @Mutation()
  @Allow(Permission.SuperAdmin)
  @Transaction()
  async updatePickupPoint(
    @Ctx() ctx: RequestContext,
    @Args('id') id: ID,
    @Args('input') input: UpdatePickupPointInput,
  ): Promise<PickupPoint> {
    Logger.info(`Admin更新自提点 ID: ${id}`, this.loggerContext);
    return this.pickupPointService.updatePickupPoint(ctx, id, input);
  }

  /**
   * Admin：删除自提点
   * 需要 SuperAdmin 权限
   */
  @Mutation()
  @Allow(Permission.SuperAdmin)
  @Transaction()
  async deletePickupPoint(
    @Ctx() ctx: RequestContext,
    @Args('id') id: ID,
  ): Promise<DeletionResponse> {
    try {
      Logger.info(`Admin删除自提点 ID: ${id}`, this.loggerContext);
      const success = await this.pickupPointService.deletePickupPoint(ctx, id);

      if (success) {
        return {
          result: 'DELETED',
          message: '自提点删除成功',
        };
      } else {
        return {
          result: 'NOT_DELETED',
          message: '未找到该自提点或删除失败',
        };
      }
    } catch (error) {
      Logger.error(`Admin删除自提点失败: ${error.message}`, this.loggerContext);
      return {
        result: 'NOT_DELETED',
        message: error instanceof Error ? error.message : '删除失败',
      };
    }
  }

  /**
   * Admin：切换自提点启用/禁用状态
   * 需要 SuperAdmin 权限
   */
  @Mutation()
  @Allow(Permission.SuperAdmin)
  @Transaction()
  async togglePickupPointActive(
    @Ctx() ctx: RequestContext,
    @Args('id') id: ID,
  ): Promise<PickupPoint> {
    Logger.info(`Admin切换自提点状态 ID: ${id}`, this.loggerContext);
    return this.pickupPointService.toggleActive(ctx, id);
  }
}
