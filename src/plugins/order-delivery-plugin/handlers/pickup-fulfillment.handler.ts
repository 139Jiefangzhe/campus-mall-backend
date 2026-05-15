/**
 * ============================================================================
 * 模块名: M3 - 到校自提处理器
 * 作者: Campus Mall Team
 * 创建日期: 2025-01-15
 * 描述: 到校自提配送方式的处理逻辑，生成自提码并管理自提流程
 * ============================================================================
 */

import {
    FulfillmentHandler,
    CreateFulfillmentResult,
    LanguageCode,
    Logger,
} from '@vendure/core';

/**
 * 自提状态枚举
 */
export enum PickupStatus {
    PENDING = 'Pending',       // 待自提
    READY = 'Ready',           // 待领取（商品已到达自提点）
    PICKED_UP = 'PickedUp',    // 已自提
    EXPIRED = 'Expired',       // 已过期（超过有效期）
}

/**
 * 生成6位自提码
 * 规则：大写字母+数字，去除易混淆字符（0/O, 1/I/L等）
 * @returns 6位随机自提码
 */
export function generatePickupCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}

/**
 * 计算自提码过期时间
 * 默认自提有效期为3天
 * @returns 过期时间戳
 */
function calculateExpiryDate(): Date {
    const expiry = new Date();
    expiry.setDate(expiry.getDate() + 3); // 3天后过期
    return expiry;
}

/**
 * 到校自提配送处理器
 * 负责处理到校自提配送方式的全生命周期
 */
export const pickupFulfillmentHandler: FulfillmentHandler = {
    // 处理器唯一编码
    code: 'pickup',

    // 处理器显示描述
    description: [
        {
            languageCode: LanguageCode.zh_Hans,
            value: '到校自提，凭自提码取货',
        },
        {
            languageCode: LanguageCode.en,
            value: 'Pickup at school with pickup code',
        },
    ],

    // 配置参数定义（自提无需额外参数，自提点通过订单自定义字段传递）
    args: {},

    /**
     * 创建自提发货单
     * @param ctx - Vendure请求上下文
     * @param orders - 关联的订单列表
     * @param orderItems - 订单商品项
     * @param args - 处理参数
     * @returns 创建发货结果，包含自提码和过期时间
     */
    createFulfillment: async (
        ctx,
        orders,
        orderItems,
        args,
    ): Promise<CreateFulfillmentResult> => {
        try {
            // 生成6位随机自提码
            const pickupCode = generatePickupCode();

            // 计算自提码有效期（3天）
            const expiryDate = calculateExpiryDate();

            // 获取订单关联的自提点信息
            const order = orders[0];
            const pickupPointId = order?.customFields?.pickupPointId || '';

            Logger.info(
                `创建自提发货单 - 订单: ${order?.code}, 自提码: ${pickupCode}, 过期时间: ${expiryDate.toISOString()}`,
                'PickupFulfillmentHandler',
            );

            // 返回发货创建结果
            return {
                status: PickupStatus.PENDING,
                trackingData: {
                    pickupCode,
                    expiryDate: expiryDate.toISOString(),
                    pickupPointId,
                    createdAt: new Date().toISOString(),
                },
                // 自定义元数据
                customFields: {
                    pickupCode,
                    pickupExpiryDate: expiryDate.toISOString(),
                    pickupStatus: PickupStatus.PENDING,
                    pickupPointId,
                    pickupTime: null, // 自提时间（实际自提后更新）
                },
            };
        } catch (error) {
            Logger.error(`创建自提发货单失败: ${(error as Error).message}`, 'PickupFulfillmentHandler');
            throw new Error(`自提发货单创建失败: ${(error as Error).message}`);
        }
    },

    /**
     * 自提状态流转处理
     */
    onFulfillmentTransition: async (
        fromState,
        toState,
        data,
    ) => {
        Logger.info(
            `自提状态流转 - 发货单: ${data.fulfillment.id}, 从: ${fromState} 到: ${toState}`,
            'PickupFulfillmentHandler',
        );
    },
};
