/**
 * ============================================================================
 * 模块名: M3 - 订单配送模块入口
 * 作者: Campus Mall Team
 * 创建日期: 2025-01-15
 * 描述: 模块统一导出，简化其他模块的导入路径
 * ============================================================================
 */

// 主插件
export { OrderDeliveryPlugin, OrderDeliveryPluginOptions } from './order-delivery.plugin';

// 配送处理器
export { logisticsFulfillmentHandler, LogisticsStatus } from './handlers/logistics-fulfillment.handler';
export {
    pickupFulfillmentHandler,
    generatePickupCode,
    PickupStatus,
} from './handlers/pickup-fulfillment.handler';
export {
    homeDeliveryFulfillmentHandler,
    HomeDeliveryStatus,
    DeliveryPerson,
} from './handlers/home-delivery-fulfillment.handler';

// 服务
export { OrderTimeoutService, OrderTimeoutJobData } from './services/order-timeout.service';
export {
    RefundService,
    RefundResult,
    RefundStatus,
    ApplyRefundInput,
    RefundRecord,
} from './services/refund.service';

// 实体/配置
export { orderCustomFields } from './entities/order-custom-fields';

// API
export { shopSchemaExtensions, adminSchemaExtensions } from './api/schema-extensions';
export { OrderDeliveryShopResolver } from './api/shop-resolver';
export { OrderDeliveryAdminResolver } from './api/admin-resolver';
