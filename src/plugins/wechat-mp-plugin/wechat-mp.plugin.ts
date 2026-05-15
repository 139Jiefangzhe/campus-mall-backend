/**
 * 模块：M7-微信小程序API
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 * 文件说明：微信小程序API插件主文件
 * 功能：注册所有服务、实体、Resolver和中间件，提供微信登录、购物车、订单、优惠券、积分和消息通知功能
 */

import { PluginCommonModule, VendurePlugin, Type } from '@vendure/core';
import { NestMiddleware, MiddlewareConsumer, RequestMethod } from '@nestjs/common';

// 导入实体
import { Coupon, CustomerCoupon, PointRecord, PointRule } from './entities';

// 导入服务
import {
  WechatAuthService,
  CartService,
  OrderShopService,
  CouponService,
  PointService,
  WechatMessageService,
} from './services';

// 导入Resolver
import { WechatShopResolver, WechatAdminResolver } from './api';

// 导入Schema扩展
import { shopApiExtensions, adminApiExtensions } from './api/schema-extensions';

// 导入中间件
import { JwtAuthMiddleware } from './middleware/jwt-auth.middleware';

/**
 * 微信小程序API插件
 *
 * 功能模块：
 * 1. 微信登录鉴权 - 基于code2Session获取openid，JWT token签发与刷新
 * 2. 购物车API - 查询、添加、更新数量、删除、选中/取消选中
 * 3. 订单API - 创建订单（含配送方式和学生选择）、查询列表/详情、取消订单
 * 4. 优惠券API - 查询可用、领取、验证、使用
 * 5. 积分API - 查询余额、积分明细、积分兑换
 * 6. 消息通知 - 发送微信订阅消息、订单状态变更通知
 *
 * 使用方式：
 * 在VendureConfig的plugins数组中添加 WechatMpPlugin
 */
@VendurePlugin({
  // 导入所需模块
  imports: [PluginCommonModule],

  // 注册实体（TypeORM会自动创建对应的数据库表）
  entities: [Coupon, CustomerCoupon, PointRecord, PointRule],

  // 注册Provider（服务和Resolver）
  providers: [
    // 服务
    WechatAuthService,
    CartService,
    OrderShopService,
    CouponService,
    PointService,
    WechatMessageService,
  ],

  // Shop API配置
  shopApiExtensions: {
    // GraphQL Schema类型定义
    schema: shopApiExtensions,
    // Resolvers
    resolvers: [WechatShopResolver],
  },

  // Admin API配置
  adminApiExtensions: {
    // GraphQL Schema类型定义
    schema: adminApiExtensions,
    // Resolvers
    resolvers: [WechatAdminResolver],
  },

  // 插件配置
  configuration: (config) => {
    // 可以在这里修改VendureConfig
    // 例如添加自定义字段、配置订单流程等
    return config;
  },

  // 兼容性声明
  compatibility: '^3.0.0',
})
export class WechatMpPlugin {
  /**
   * 配置中间件
   * 注册JWT认证中间件到指定路由
   */
  configure(consumer: MiddlewareConsumer) {
    // 将JWT认证中间件应用到Shop API路径
    consumer
      .apply(JwtAuthMiddleware)
      .forRoutes(
        // 只处理Shop API的GraphQL端点
        { path: 'shop-api', method: RequestMethod.ALL },
        // 可选：如果API有REST端点也可以添加
        { path: 'api/wechat/*', method: RequestMethod.ALL },
      );
  }
}
