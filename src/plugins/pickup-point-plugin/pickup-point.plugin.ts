/**
 * ============================================================================
 * 模块名称: M5 自提点管理插件 - 插件主文件
 * 模块描述: Vendure插件定义，注册实体、服务、Resolver和GraphQL Schema扩展
 * 作者: Campus Mall Team
 * 创建日期: 2025-05-13
 * ============================================================================
 */

import { PluginCommonModule, VendurePlugin } from '@vendure/core';

// 实体
import { PickupPoint } from './entities/pickup-point.entity';

// 服务
import { PickupPointService } from './services/pickup-point.service';

// Resolvers
import { PickupPointShopResolver } from './api/shop-resolver';
import { PickupPointAdminResolver } from './api/admin-resolver';

// Schema 扩展
import {
  pickupPointShopSchema,
  pickupPointAdminSchema,
} from './api/schema-extensions';

/**
 * M5 自提点管理插件
 *
 * 功能：
 * 1. 自提点信息管理（名称、地址、经纬度、营业时间）
 * 2. 按学校筛选自提点
 * 3. 根据用户位置推荐最近自提点（Haversine距离计算）
 * 4. 自提点启用/禁用管理
 *
 * Shop API：
 * - pickupPoints(schoolId): 查询可用自提点列表
 * - nearestPickupPoint(latitude, longitude): 查找最近自提点
 *
 * Admin API：
 * - pickupPointsAdmin: 查询所有自提点（支持分页、筛选、排序）
 * - pickupPointAdmin(id): 根据ID查询自提点
 * - createPickupPoint: 创建自提点
 * - updatePickupPoint: 更新自提点
 * - deletePickupPoint: 删除自提点
 * - togglePickupPointActive: 启用/禁用自提点
 */
@VendurePlugin({
  // 导入Vendure通用模块，提供数据库连接、配置等基础能力
  imports: [PluginCommonModule],

  // 注册TypeORM实体，自动创建数据库表
  entities: [PickupPoint],

  // 注册服务，供Resolver注入使用
  providers: [PickupPointService],

  // 注册GraphQL Resolvers
  shopApiExtensions: {
    // Shop API Schema扩展
    schema: pickupPointShopSchema,
    // Shop API Resolvers
    resolvers: [PickupPointShopResolver],
  },

  adminApiExtensions: {
    // Admin API Schema扩展
    schema: pickupPointAdminSchema,
    // Admin API Resolvers
    resolvers: [PickupPointAdminResolver],
  },

  // 插件配置
  configuration: (config) => {
    // 可以在这里进行运行时配置
    return config;
  },
})
export class PickupPointPlugin {}
