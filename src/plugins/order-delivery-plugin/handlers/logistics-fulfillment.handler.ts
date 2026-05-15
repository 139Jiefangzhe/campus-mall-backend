/**
 * ============================================================================
 * 模块名: M3 - 物流快递配送处理器
 * 作者: Campus Mall Team
 * 创建日期: 2025-01-15
 * 描述: 物流快递配送方式的处理逻辑，创建物流单号并跟踪配送状态
 * ============================================================================
 */

import {
    FulfillmentHandler,
    CreateFulfillmentResult,
    LanguageCode,
    Logger,
} from '@vendure/core';

// 物流跟踪号前缀
const LOGISTICS_TRACKING_PREFIX = 'LG';

/**
 * 生成物流跟踪单号
 * 格式: LG + 年月日 + 6位随机数
 */
function generateTrackingNumber(): string {
    const date = new Date();
    const dateStr = date.getFullYear().toString() +
        String(date.getMonth() + 1).padStart(2, '0') +
        String(date.getDate()).padStart(2, '0');
    const random = Math.floor(Math.random() * 900000 + 100000);
    return `${LOGISTICS_TRACKING_PREFIX}${dateStr}${random}`;
}

/**
 * 物流状态枚举
 */
export enum LogisticsStatus {
    PENDING = 'Pending',       // 待发货
    SHIPPED = 'Shipped',       // 已发货
    IN_TRANSIT = 'InTransit',  // 运输中
    DELIVERED = 'Delivered',   // 已送达
}

/**
 * 物流快递配送处理器
 * 负责处理物流快递配送方式的全生命周期
 */
export const logisticsFulfillmentHandler: FulfillmentHandler = {
    // 处理器唯一编码
    code: 'logistics',

    // 处理器显示描述
    description: [
        {
            languageCode: LanguageCode.zh_Hans,
            value: '物流快递配送，快递到学校后短信通知',
        },
        {
            languageCode: LanguageCode.en,
            value: 'Logistics delivery, SMS notification when arriving at school',
        },
    ],

    // 配置参数定义（物流快递无额外参数）
    args: {},

    /**
     * 创建物流发货单
     * @param ctx - Vendure请求上下文
     * @param orders - 关联的订单列表
     * @param orderItems - 订单商品项
     * @param args - 处理参数
     * @returns 创建发货结果，包含物流跟踪号
     */
    createFulfillment: async (
        ctx,
        orders,
        orderItems,
        args,
    ): Promise<CreateFulfillmentResult> => {
        try {
            // 生成物流跟踪单号
            const trackingNumber = generateTrackingNumber();

            // 获取收货信息（使用订单的配送地址）
            const order = orders[0];
            const shippingAddress = order?.shippingAddress;

            Logger.info(
                `创建物流发货单 - 订单: ${order?.code}, 物流单号: ${trackingNumber}`,
                'LogisticsFulfillmentHandler',
            );

            // TODO: 对接第三方物流API创建物流单
            // const logisticsResponse = await thirdPartyLogisticsAPI.createOrder({
            //   trackingNumber,
            //   recipient: shippingAddress?.fullName,
            //   phone: shippingAddress?.phoneNumber,
            //   address: formatAddress(shippingAddress),
            // });

            // 返回发货创建结果
            return {
                status: LogisticsStatus.PENDING,
                trackingData: {
                    trackingNumber,
                    carrier: '标准快递',
                    createdAt: new Date().toISOString(),
                    recipient: shippingAddress?.fullName || '',
                    phone: shippingAddress?.phoneNumber || '',
                },
                // 自定义元数据
                customFields: {
                    logisticsTrackingNumber: trackingNumber,
                    logisticsCarrier: 'standard_express',
                    logisticsStatus: LogisticsStatus.PENDING,
                    logisticsCreatedAt: new Date().toISOString(),
                },
            };
        } catch (error) {
            Logger.error(`创建物流发货单失败: ${(error as Error).message}`, 'LogisticsFulfillmentHandler');
            throw new Error(`物流发货单创建失败: ${(error as Error).message}`);
        }
    },

    /**
     * 检查物流配送状态
     * @param ctx - Vendure请求上下文
     * @param fulfillment - 发货单实体
     * @returns 当前物流状态
     */
    onFulfillmentTransition: async (
        fromState,
        toState,
        data,
    ) => {
        Logger.info(
            `物流状态流转 - 发货单: ${data.fulfillment.id}, 从: ${fromState} 到: ${toState}`,
            'LogisticsFulfillmentHandler',
        );
    },
};
