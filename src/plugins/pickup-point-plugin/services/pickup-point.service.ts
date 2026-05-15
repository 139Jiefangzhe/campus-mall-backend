/**
 * ============================================================================
 * 模块名称: M5 自提点管理插件 - 自提点服务层
 * 模块描述: 提供自提点的增删改查、按学校筛选、最近自提点推荐等业务逻辑
 * 作者: Campus Mall Team
 * 创建日期: 2025-05-13
 * ============================================================================
 */

import { Injectable } from '@nestjs/common';
import {
  TransactionalConnection,
  ID,
  RequestContext,
  UserInputError,
  Logger,
  ListQueryBuilder,
  ListQueryOptions,
  PaginatedList,
} from '@vendure/core';

import { Repository } from 'typeorm';

import { PickupPoint } from '../entities/pickup-point.entity';

/**
 * 创建自提点输入参数
 */
export interface CreatePickupPointInput {
  name: string;
  schoolId: string;
  schoolName: string;
  address: string;
  longitude: number;
  latitude: number;
  businessHours: string;
  contactPhone?: string | null;
  manager?: string | null;
}

/**
 * 更新自提点输入参数
 */
export interface UpdatePickupPointInput {
  name?: string;
  schoolId?: string;
  schoolName?: string;
  address?: string;
  longitude?: number;
  latitude?: number;
  businessHours?: string;
  contactPhone?: string | null;
  manager?: string | null;
  isActive?: boolean;
}

/**
 * Haversine公式计算两点间距离（公里）
 * 使用球面三角学计算地球表面两点之间的最短距离
 *
 * @param lat1 第一点纬度
 * @param lon1 第一点经度
 * @param lat2 第二点纬度
 * @param lon2 第二点经度
 * @returns 距离（公里）
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371; // 地球平均半径（公里）

  // 将角度转换为弧度
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  // Haversine公式核心计算
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // 返回距离（公里）
}

@Injectable()
export class PickupPointService {
  private readonly loggerContext = 'PickupPointService';

  constructor(
    private connection: TransactionalConnection,
    private listQueryBuilder: ListQueryBuilder,
  ) {}

  /**
   * ------------------------------------------------------------------------
   * 获取 PickupPoint 的 TypeORM Repository
   * ------------------------------------------------------------------------
   */
  private getRepo(ctx: RequestContext): Repository<PickupPoint> {
    return this.connection.getRepository(ctx, PickupPoint);
  }

  /**
   * ------------------------------------------------------------------------
   * 创建自提点
   * ------------------------------------------------------------------------
   */
  async createPickupPoint(
    ctx: RequestContext,
    input: CreatePickupPointInput,
  ): Promise<PickupPoint> {
    try {
      const repo = this.getRepo(ctx);

      const pickupPoint = new PickupPoint({
        name: input.name,
        schoolId: input.schoolId,
        schoolName: input.schoolName,
        address: input.address,
        longitude: input.longitude,
        latitude: input.latitude,
        businessHours: input.businessHours,
        contactPhone: input.contactPhone ?? null,
        manager: input.manager ?? null,
        isActive: true,
      });

      const saved = await repo.save(pickupPoint);
      Logger.info(`自提点创建成功: ${saved.name} (ID: ${saved.id})`, this.loggerContext);
      return saved;
    } catch (error) {
      Logger.error(`创建自提点失败: ${error.message}`, this.loggerContext);
      throw new UserInputError(`创建自提点失败: ${error.message}`);
    }
  }

  /**
   * ------------------------------------------------------------------------
   * 更新自提点
   * ------------------------------------------------------------------------
   */
  async updatePickupPoint(
    ctx: RequestContext,
    id: ID,
    input: UpdatePickupPointInput,
  ): Promise<PickupPoint> {
    try {
      const repo = this.getRepo(ctx);
      const pickupPoint = await repo.findOne({
        where: { id: id as string },
      });

      if (!pickupPoint) {
        throw new UserInputError(`未找到ID为 ${id} 的自提点`);
      }

      // 更新字段（仅更新传入的字段）
      if (input.name !== undefined) pickupPoint.name = input.name;
      if (input.schoolId !== undefined) pickupPoint.schoolId = input.schoolId;
      if (input.schoolName !== undefined)
        pickupPoint.schoolName = input.schoolName;
      if (input.address !== undefined) pickupPoint.address = input.address;
      if (input.longitude !== undefined) pickupPoint.longitude = input.longitude;
      if (input.latitude !== undefined) pickupPoint.latitude = input.latitude;
      if (input.businessHours !== undefined)
        pickupPoint.businessHours = input.businessHours;
      if (input.contactPhone !== undefined)
        pickupPoint.contactPhone = input.contactPhone;
      if (input.manager !== undefined) pickupPoint.manager = input.manager;
      if (input.isActive !== undefined) pickupPoint.isActive = input.isActive;

      const updated = await repo.save(pickupPoint);
      Logger.info(`自提点更新成功: ${updated.name} (ID: ${updated.id})`, this.loggerContext);
      return updated;
    } catch (error) {
      Logger.error(`更新自提点失败: ${error.message}`, this.loggerContext);
      throw error instanceof UserInputError
        ? error
        : new UserInputError(`更新自提点失败: ${error.message}`);
    }
  }

  /**
   * ------------------------------------------------------------------------
   * 删除自提点
   * ------------------------------------------------------------------------
   */
  async deletePickupPoint(ctx: RequestContext, id: ID): Promise<boolean> {
    try {
      const repo = this.getRepo(ctx);
      const result = await repo.delete(id as string);
      const success = result.affected !== undefined && result.affected > 0;

      if (success) {
        Logger.info(`自提点删除成功 (ID: ${id})`, this.loggerContext);
      } else {
        Logger.warn(`删除自提点失败，未找到ID: ${id}`, this.loggerContext);
      }

      return success;
    } catch (error) {
      Logger.error(`删除自提点失败: ${error.message}`, this.loggerContext);
      throw new UserInputError(`删除自提点失败: ${error.message}`);
    }
  }

  /**
   * ------------------------------------------------------------------------
   * 根据ID查询自提点
   * ------------------------------------------------------------------------
   */
  async findOne(
    ctx: RequestContext,
    id: ID,
  ): Promise<PickupPoint | null> {
    const repo = this.getRepo(ctx);
    return repo.findOne({ where: { id: id as string } });
  }

  /**
   * ------------------------------------------------------------------------
   * 按学校ID筛选自提点
   * ------------------------------------------------------------------------
   */
  async findBySchool(
    ctx: RequestContext,
    schoolId: string,
    options?: ListQueryOptions<PickupPoint>,
  ): Promise<PaginatedList<PickupPoint>> {
    try {
      return this.listQueryBuilder
        .build(PickupPoint, options, {
          ctx,
          where: { schoolId, isActive: true },
        })
        .getManyAndCount()
        .then(([items, totalItems]) => ({
          items,
          totalItems,
        }));
    } catch (error) {
      Logger.error(`按学校筛选自提点失败: ${error.message}`, this.loggerContext);
      throw new UserInputError(`查询失败: ${error.message}`);
    }
  }

  /**
   * ------------------------------------------------------------------------
   * 查询所有启用的自提点（Shop API使用）
   * ------------------------------------------------------------------------
   */
  async findAllActive(
    ctx: RequestContext,
    schoolId?: string,
  ): Promise<PickupPoint[]> {
    try {
      const repo = this.getRepo(ctx);

      const whereCondition: any = { isActive: true };
      if (schoolId) {
        whereCondition.schoolId = schoolId;
      }

      return repo.find({
        where: whereCondition,
        order: { createdAt: 'DESC' },
      });
    } catch (error) {
      Logger.error(`查询可用自提点失败: ${error.message}`, this.loggerContext);
      throw new UserInputError(`查询失败: ${error.message}`);
    }
  }

  /**
   * ------------------------------------------------------------------------
   * 查询所有自提点（Admin使用，支持分页筛选）
   * ------------------------------------------------------------------------
   */
  async findAll(
    ctx: RequestContext,
    options?: ListQueryOptions<PickupPoint>,
  ): Promise<PaginatedList<PickupPoint>> {
    try {
      return this.listQueryBuilder
        .build(PickupPoint, options, { ctx })
        .getManyAndCount()
        .then(([items, totalItems]) => ({
          items,
          totalItems,
        }));
    } catch (error) {
      Logger.error(`查询自提点列表失败: ${error.message}`, this.loggerContext);
      throw new UserInputError(`查询失败: ${error.message}`);
    }
  }

  /**
   * ------------------------------------------------------------------------
   * 查找最近的自提点
   * ------------------------------------------------------------------------
   * 使用Haversine公式计算距离，返回距离最近的自提点
   *
   * @param ctx 请求上下文
   * @param latitude 用户纬度
   * @param longitude 用户经度
   * @param schoolId 可选的学校ID筛选
   * @returns 最近的自提点（包含距离字段）
   * ------------------------------------------------------------------------
   */
  async findNearest(
    ctx: RequestContext,
    latitude: number,
    longitude: number,
    schoolId?: string,
  ): Promise<PickupPoint | null> {
    try {
      // 获取所有可用自提点
      const pickupPoints = await this.findAllActive(ctx, schoolId);

      if (pickupPoints.length === 0) {
        Logger.warn('没有找到可用的自提点', this.loggerContext);
        return null;
      }

      // 计算每个自提点的距离，并排序
      const withDistance = pickupPoints.map((pp) => {
        const dist = calculateDistance(
          latitude,
          longitude,
          pp.latitude,
          pp.longitude,
        );
        return {
          ...pp,
          distance: Math.round(dist * 100) / 100, // 保留两位小数（公里）
        };
      });

      // 按距离升序排序
      withDistance.sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));

      const nearest = withDistance[0];
      Logger.info(
        `最近自提点: ${nearest.name}，距离: ${nearest.distance}公里`,
        this.loggerContext,
      );

      return nearest;
    } catch (error) {
      Logger.error(`查找最近自提点失败: ${error.message}`, this.loggerContext);
      throw new UserInputError(`查找失败: ${error.message}`);
    }
  }

  /**
   * ------------------------------------------------------------------------
   * 查找附近的自提点列表（按距离排序）
   * ------------------------------------------------------------------------
   */
  async findNearby(
    ctx: RequestContext,
    latitude: number,
    longitude: number,
    schoolId?: string,
    limit: number = 10,
  ): Promise<PickupPoint[]> {
    try {
      const pickupPoints = await this.findAllActive(ctx, schoolId);

      // 计算距离并排序
      const withDistance = pickupPoints.map((pp) => {
        const dist = calculateDistance(
          latitude,
          longitude,
          pp.latitude,
          pp.longitude,
        );
        return {
          ...pp,
          distance: Math.round(dist * 100) / 100,
        };
      });

      // 按距离升序排序
      withDistance.sort(
        (a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity),
      );

      // 返回前N个
      return withDistance.slice(0, limit);
    } catch (error) {
      Logger.error(`查找附近自提点失败: ${error.message}`, this.loggerContext);
      throw new UserInputError(`查找失败: ${error.message}`);
    }
  }

  /**
   * ------------------------------------------------------------------------
   * 切换自提点启用/禁用状态
   * ------------------------------------------------------------------------
   */
  async toggleActive(
    ctx: RequestContext,
    id: ID,
  ): Promise<PickupPoint> {
    try {
      const repo = this.getRepo(ctx);
      const pickupPoint = await repo.findOne({
        where: { id: id as string },
      });

      if (!pickupPoint) {
        throw new UserInputError(`未找到ID为 ${id} 的自提点`);
      }

      pickupPoint.isActive = !pickupPoint.isActive;
      const updated = await repo.save(pickupPoint);

      Logger.info(
        `自提点状态切换: ${updated.name} -> ${updated.isActive ? '启用' : '禁用'}`,
        this.loggerContext,
      );
      return updated;
    } catch (error) {
      Logger.error(`切换自提点状态失败: ${error.message}`, this.loggerContext);
      throw error instanceof UserInputError
        ? error
        : new UserInputError(`切换状态失败: ${error.message}`);
    }
  }
}
