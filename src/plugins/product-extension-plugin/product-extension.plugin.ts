/**
 * 模块名：商品扩展插件
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 * 描述：Vendure 商品扩展插件主入口
 *       负责注册自定义字段、GraphQL Schema 扩展、Resolver、Service 等
 *       所有功能通过 Vendure Plugin 机制实现，不修改核心源码
 */

import { PluginCommonModule, VendurePlugin } from '@vendure/core';
import { NestModule, MiddlewareConsumer } from '@nestjs/common';
import { ProductExtensionService } from './services/product-extension.service';
import { ProductExtensionShopResolver } from './api/shop-resolver';
import { ProductExtensionAdminResolver } from './api/admin-resolver';
import {
  shopSchemaExtensions,
  adminSchemaExtensions,
} from './api/schema-extensions';

// ============================================
// 插件定义
// ============================================

/**
 * ProductExtensionPlugin - 商品扩展插件
 *
 * 本插件通过 Vendure 的插件系统扩展了以下功能：
 *
 * 1. 自定义字段扩展：
 *    - isNew: 新品标记（boolean）
 *    - tags: 商品标签数组（string[]）
 *    - deliveryTypes: 配送方式数组（string[]）
 *    - weeklySales: 周销量（number）
 *    - originalPrice: 原价（number）
 *
 * 2. Shop API 扩展：
 *    - productsByCategory: 按分类筛选
 *    - productsByTag: 按标签筛选
 *    - searchProducts: 名称模糊搜索
 *    - hotProducts: 热销榜单
 *    - newProducts: 新品推荐
 *
 * 3. Admin API 扩展：
 *    - 批量标签管理
 *    - 新品标记批量设置
 *    - 周销量调整
 *    - 配送方式批量更新
 *    - 销量统计报表
 *
 * 使用方式：在 VendureConfig 的 plugins 数组中引入本插件即可
 * import { ProductExtensionPlugin } from './plugins/product-extension-plugin/product-extension.plugin';
 * plugins: [ProductExtensionPlugin]
 */
@VendurePlugin({
  // ============================================
  // 导入的模块
  // ============================================
  // PluginCommonModule 提供了 Vendure 核心服务的访问
  imports: [PluginCommonModule],

  // ============================================
  // 提供的服务（Provider）
  // ============================================
  // 注册 Service 和 Resolver，使其可以被 NestJS 依赖注入系统管理
  providers: [
    // 业务逻辑服务
    ProductExtensionService,
    // Shop API GraphQL Resolver
    ProductExtensionShopResolver,
    // Admin API GraphQL Resolver
    ProductExtensionAdminResolver,
  ],

  // ============================================
  // Shop API 配置
  // ============================================
  // 注册 Shop API 的 GraphQL schema 扩展和 resolver
  shopApiExtensions: {
    // GraphQL schema 类型定义
    schema: shopSchemaExtensions,
    // 处理查询的 resolver
    resolvers: [ProductExtensionShopResolver],
  },

  // ============================================
  // Admin API 配置
  // ============================================
  // 注册 Admin API 的 GraphQL schema 扩展和 resolver
  adminApiExtensions: {
    // GraphQL schema 类型定义
    schema: adminSchemaExtensions,
    // 处理查询的 resolver
    resolvers: [ProductExtensionAdminResolver],
  },

  // ============================================
  // Admin UI 扩展配置
  // ============================================
  // 注册 Admin UI 的自定义组件（用于在后台管理界面显示自定义字段）
  adminUiExtensions: {
    // UI 扩展路径
    extensionPath: __dirname,
    // 自定义导航菜单和页面配置
    // 使用 Vendure 内置的自定义字段渲染，无需额外 UI 组件
  },

  // ============================================
  // 配置兼容性
  // ============================================
  // 声明本插件的兼容性信息
  compatibility: '^3.0.0',
})
export class ProductExtensionPlugin implements NestModule {
  /**
   * 配置中间件（可选）
   * 如果需要对请求进行统一处理，可以在此配置中间件
   */
  configure(consumer: MiddlewareConsumer) {
    // 当前无需中间件
    // 如需添加日志、认证检查等中间件，可在此配置
  }
}
