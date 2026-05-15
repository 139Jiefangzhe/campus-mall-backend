/**
 * 模块：M6-支付集成
 * 文件：微信支付插件入口文件
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 *
 * 导出微信支付插件的所有公共API，方便外部模块导入使用。
 *
 * 使用方式：
 * ```typescript
 * import { WechatPayPlugin } from './plugins/wechat-pay-plugin';
 * // 或
 * import { WechatPayPlugin } from '@plugins/wechat-pay-plugin';
 * ```
 */

// 插件主类
export { WechatPayPlugin } from './wechat-pay.plugin';

// 支付处理器
export { wechatPayPaymentHandler } from './handlers/wechat-pay.handler';

// 服务
export { WechatPaySdkService } from './services/wechat-pay-sdk.service';
export { WechatNotifyService } from './services/wechat-notify.service';
export { RefundAdminService } from './services/refund-admin.service';
export { PaymentPrepareService } from './services/payment-prepare.service';

// 控制器
export { WechatNotifyController } from './controllers/notify.controller';

// GraphQL解析器
export { PaymentPrepareResolver } from './api/payment-prepare.resolver';

// Schema扩展
export { shopApiExtensions, adminApiExtensions } from './api/schema-extensions';
