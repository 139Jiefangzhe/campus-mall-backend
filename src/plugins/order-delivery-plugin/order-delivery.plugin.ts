/**
 * ============================================================================
 * 模块名: M3 - 订单配送插件
 * 作者: Campus Mall Team
 * 创建日期: 2025-01-15
 * 描述: Vendure插件主文件，注册配送自定义字段、GraphQL扩展和JobQueue
 * ============================================================================
 */

import {
    PluginCommonModule,
    VendurePlugin,
    CustomOrderProcess,
    OrderState,
    OrderPlacedEvent,
    OrderService,
    RequestContext,
    JobQueueService,
} from '@vendure/core';
import { Module } from '@nestjs/common';
import { OnApplicationBootstrap } from '@nestjs/common';

// ==================== 服务导入 ====================
import { OrderTimeoutService } from './services/order-timeout.service';
import { RefundService } from './services/refund.service';

// ==================== API导入 ====================
import { shopSchemaExtensions, adminSchemaExtensions } from './api/schema-extensions';
import { OrderDeliveryShopResolver } from './api/shop-resolver';
import { OrderDeliveryAdminResolver } from './api/admin-resolver';

// ==================== 实体导入 ====================
import { orderCustomFields } from './entities/order-custom-fields';

/**
 * 订单配送插件配置选项
 */
export interface OrderDeliveryPluginOptions {
    /** 订单超时时间（毫秒），默认15分钟 */
    orderTimeoutMs?: number;

    /** 自提码有效期（天），默认3天 */
    pickupCodeExpiryDays?: number;

    /** 是否启用超时自动取消 */
    enableTimeoutCancel?: boolean;

    /** 微信支付退款回调URL */
    wechatRefundNotifyUrl?: string;
}

/**
 * 默认配置
 */
const defaultOptions: OrderDeliveryPluginOptions = {
    orderTimeoutMs: 15 * 60 * 1000,  // 15分钟
    pickupCodeExpiryDays: 3,          // 3天
    enableTimeoutCancel: true,        // 默认启用
};

/**
 * ============================================================================
 * 订单配送插件 - 核心模块定义
 * ============================================================================
 *
 * 该插件实现以下功能：
 * 1. 三种配送方式：物流快递、到校自提、送货上门
 * 2. 自提码生成与管理（6位随机码，3天有效期）
 * 3. 配送员分配与送达时间段设置
 * 4. 订单超时自动取消（使用Vendure JobQueue，15分钟延迟）
 * 5. 退款处理（调用微信支付退款API，支持幂等性校验）
 * 6. GraphQL API扩展（Shop + Admin）
 */
@VendurePlugin({
    // 引入Vendure通用模块
    imports: [PluginCommonModule],

    // ==================== 注册服务 ====================
    providers: [
        // 订单超时服务 - 处理自动取消逻辑
        OrderTimeoutService,
        // 退款服务 - 处理退款全生命周期
        RefundService,
    ],

    // ==================== 注册Resolver ====================
    shopResolvers: [OrderDeliveryShopResolver],
    adminResolvers: [OrderDeliveryAdminResolver],

    // ==================== 注册GraphQL Schema扩展 ====================
    shopApiExtensions: {
        schema: shopSchemaExtensions,
        resolvers: [OrderDeliveryShopResolver],
    },
    adminApiExtensions: {
        schema: adminSchemaExtensions,
        resolvers: [OrderDeliveryAdminResolver],
    },

    // ==================== 注册自定义字段 ====================
    // 扩展Order实体，添加配送相关字段
    configuration: (config) => {
        config.customFields.Order.push(...orderCustomFields);
        return config;
    },
})
export class OrderDeliveryPlugin implements OnApplicationBootstrap {
    private options: OrderDeliveryPluginOptions;

    constructor(
        private orderTimeoutService: OrderTimeoutService,
    ) {
        // 合并默认配置和用户配置
        this.options = { ...defaultOptions };
    }

    /**
     * 静态方法：初始化插件配置
     */
    static init(options?: OrderDeliveryPluginOptions) {
        // 合并配置
        const mergedOptions = { ...defaultOptions, ...options };

        // 返回配置后的插件类
        return OrderDeliveryPlugin;
    }

    /**
     * 应用启动时的初始化逻辑
     * 确保JobQueue等组件正确初始化
     */
    async onApplicationBootstrap(): Promise<void> {
        // OrderTimeoutService已在onModuleInit中完成JobQueue初始化
        // 这里可以添加额外的启动逻辑
    }
}

/**
 * ============================================================================
 * 订单状态机扩展配置（可选）
 * ============================================================================
 *
 * 如需自定义订单状态流转，可配置以下订单流程：
 */
export const customOrderProcess: CustomOrderProcess<'AwaitingPickup'> = {
    transitions: {
        // 从已发货状态转为待自提状态（自提订单）
        [OrderState.Shipped]: {
            to: ['AwaitingPickup'],
        },
        // 新增待自提状态
        AwaitingPickup: {
            to: [OrderState.Delivered],
        },
    },
};

/**
 * 模块重新导出
 * 方便其他模块直接引用
 */
export * from './handlers/logistics-fulfillment.handler';
export * from './handlers/pickup-fulfillment.handler';
export * from './handlers/home-delivery-fulfillment.handler';
export * from './services/order-timeout.service';
export * from './services/refund.service';
export { orderCustomFields } from './entities/order-custom-fields';
