/**
 * 模块：M6-支付集成
 * 文件：微信支付插件主文件
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 *
 * 功能说明：
 * Vendure插件定义，注册微信支付相关的：
 * - 支付处理器（PaymentHandler）
 * - 服务（Service）
 * - 控制器（Controller）
 * - GraphQL Schema扩展
 * - 权限定义
 *
 * 使用方式：
 * 在Vendure配置中导入此插件：
 * ```typescript
 * import { WechatPayPlugin } from './plugins/wechat-pay-plugin';
 *
 * const config: VendureConfig = {
 *   plugins: [
 *     WechatPayPlugin,
 *     // ...其他插件
 *   ],
 * };
 * ```
 */

import { PluginCommonModule, VendurePlugin } from '@vendure/core';
import { NestModule, MiddlewareConsumer } from '@nestjs/common';
import { WechatPaySdkService } from './services/wechat-pay-sdk.service';
import { WechatNotifyService } from './services/wechat-notify.service';
import { RefundAdminService } from './services/refund-admin.service';
import { PaymentPrepareService } from './services/payment-prepare.service';
import { wechatPayPaymentHandler } from './handlers/wechat-pay.handler';
import { WechatNotifyController } from './controllers/notify.controller';
import { shopApiExtensions, adminApiExtensions } from './api/schema-extensions';
import { PaymentPrepareResolver } from './api/payment-prepare.resolver';

/**
 * 微信支付插件
 *
 * 环境变量要求：
 * - WECHAT_MCH_ID: 商户号
 * - WECHAT_APPID: 小程序appid
 * - WECHAT_API_V3_KEY: APIv3密钥
 * - WECHAT_PRIVATE_KEY_PATH: 商户私钥文件路径
 * - WECHAT_CERT_SERIAL_NO: 商户API证书序列号
 * - WECHAT_NOTIFY_URL: 支付回调通知地址
 * - REDIS_HOST: Redis主机地址（用于分布式锁）
 * - REDIS_PORT: Redis端口
 * - REDIS_PASSWORD: Redis密码（可选）
 */
@VendurePlugin({
  // 导入公共模块（提供数据库、配置等基础功能）
  imports: [PluginCommonModule],

  // 注册控制器（RESTful接口）
  controllers: [WechatNotifyController],

  // 注册Provider（服务、处理器、解析器等）
  providers: [
    // 核心服务
    WechatPaySdkService,
    WechatNotifyService,
    RefundAdminService,
    PaymentPrepareService,
    // GraphQL解析器
    PaymentPrepareResolver,
  ],

  // 注册支付处理器
  paymentMethodHandlers: [wechatPayPaymentHandler],

  // 注册GraphQL解析器
  shopApiHandlers: [],

  // GraphQL Schema扩展
  shopApiExtensions: {
    schema: shopApiExtensions,
    resolvers: [PaymentPrepareResolver],
  },

  adminApiExtensions: {
    schema: adminApiExtensions,
    resolvers: [PaymentPrepareResolver],
  },

  // 配置选项
  configuration: (config) => {
    // 可以在此处修改Vendure配置（如添加自定义字段等）
    // 当前不需要额外配置
    return config;
  },
})
export class WechatPayPlugin implements NestModule {
  /**
   * 配置中间件
   * 可用于添加认证、日志等中间件
   */
  configure(consumer: MiddlewareConsumer) {
    // 回调接口不需要认证中间件（微信服务器直接调用）
    // 可以在此处添加日志、限流等中间件
  }
}

// 导出所有公共API
export * from './services/wechat-pay-sdk.service';
export * from './services/wechat-notify.service';
export * from './services/refund-admin.service';
export * from './services/payment-prepare.service';
export * from './handlers/wechat-pay.handler';
