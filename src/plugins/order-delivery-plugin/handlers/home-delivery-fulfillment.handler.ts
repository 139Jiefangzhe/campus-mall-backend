/**
 * ============================================================================
 * 模块名: M3 - 送货上门处理器
 * 作者: Campus Mall Team
 * 创建日期: 2025-01-15
 * 描述: 送货上门配送方式的处理逻辑，分配配送员并设置送达时间段
 * ============================================================================
 */

import {
    FulfillmentHandler,
    CreateFulfillmentResult,
    LanguageCode,
    Logger,
} from '@vendure/core';

/**
 * 送货上门状态枚举
 */
export enum HomeDeliveryStatus {
    PENDING = 'Pending',           // 待分配
    ASSIGNED = 'Assigned',         // 已分配配送员
    OUT_FOR_DELIVERY = 'OutForDelivery', // 配送中
    DELIVERED = 'Delivered',       // 已送达
    FAILED = 'Failed',             // 配送失败
}

/**
 * 配送员信息接口
 */
export interface DeliveryPerson {
    id: string;
    name: string;
    phone: string;
}

/**
 * 可用配送员池（演示用，实际应从数据库或外部服务获取）
 */
const DELIVERY_PEOPLE_POOL: DeliveryPerson[] = [
    { id: 'DP001', name: '张配送', phone: '13800138001' },
    { id: 'DP002', name: '李配送', phone: '13800138002' },
    { id: 'DP003', name: '王配送', phone: '13800138003' },
];

/**
 * 分配配送员
 * 根据负载均衡策略选择配送员
 * @returns 分配的配送员信息
 */
function assignDeliveryPerson(): DeliveryPerson {
    // TODO: 实际项目中应根据配送员当前负载、位置等因素智能分配
    // 演示用：随机选择一个配送员
    const index = Math.floor(Math.random() * DELIVERY_PEOPLE_POOL.length);
    return DELIVERY_PEOPLE_POOL[index];
}

/**
 * 送货上门配送处理器
 * 负责处理送货上门配送方式的全生命周期
 */
export const homeDeliveryFulfillmentHandler: FulfillmentHandler = {
    // 处理器唯一编码
    code: 'home_delivery',

    // 处理器显示描述
    description: [
        {
            languageCode: LanguageCode.zh_Hans,
            value: '送货上门，直接送到学生宿舍',
        },
        {
            languageCode: LanguageCode.en,
            value: 'Home delivery to student dormitory',
        },
    ],

    // 配置参数定义
    // timeSlot: 用户选择的送达时间段
    // deliveryNote: 配送备注信息
    args: {
        timeSlot: {
            type: 'string',
            label: [
                { languageCode: LanguageCode.zh_Hans, value: '送达时间段' },
                { languageCode: LanguageCode.en, value: 'Delivery Time Slot' },
            ],
            required: true,
            ui: { component: 'select-form-input' },
            // 可选时间段选项
            options: [
                { value: '08:00-10:00', label: [{ languageCode: LanguageCode.zh_Hans, value: '08:00-10:00' }] },
                { value: '10:00-12:00', label: [{ languageCode: LanguageCode.zh_Hans, value: '10:00-12:00' }] },
                { value: '12:00-14:00', label: [{ languageCode: LanguageCode.zh_Hans, value: '12:00-14:00' }] },
                { value: '14:00-16:00', label: [{ languageCode: LanguageCode.zh_Hans, value: '14:00-16:00' }] },
                { value: '16:00-18:00', label: [{ languageCode: LanguageCode.zh_Hans, value: '16:00-18:00' }] },
                { value: '18:00-20:00', label: [{ languageCode: LanguageCode.zh_Hans, value: '18:00-20:00' }] },
            ],
        },
        deliveryNote: {
            type: 'string',
            label: [
                { languageCode: LanguageCode.zh_Hans, value: '配送备注' },
                { languageCode: LanguageCode.en, value: 'Delivery Note' },
            ],
            required: false,
            ui: { component: 'text-form-input' },
        },
    },

    /**
     * 创建送货上门发货单
     * @param ctx - Vendure请求上下文
     * @param orders - 关联的订单列表
     * @param orderItems - 订单商品项
     * @param args - 处理参数，包含时间段和备注
     * @returns 创建发货结果，包含配送员信息和时间段
     */
    createFulfillment: async (
        ctx,
        orders,
        orderItems,
        args,
    ): Promise<CreateFulfillmentResult> => {
        try {
            // 获取用户选择的时间段和备注
            const timeSlot = args.timeSlot as string || '';
            const deliveryNote = args.deliveryNote as string || '';

            // 分配配送员
            const deliveryPerson = assignDeliveryPerson();

            // 获取订单配送地址
            const order = orders[0];
            const shippingAddress = order?.shippingAddress;

            // 构建宿舍地址
            const dormAddress = shippingAddress
                ? `${shippingAddress.streetLine1} ${shippingAddress.streetLine2 || ''}`.trim()
                : '';

            Logger.info(
                `创建送货上门发货单 - 订单: ${order?.code}, 配送员: ${deliveryPerson.name}(${deliveryPerson.phone}), 时间段: ${timeSlot}`,
                'HomeDeliveryFulfillmentHandler',
            );

            // 返回发货创建结果
            return {
                status: HomeDeliveryStatus.PENDING,
                trackingData: {
                    timeSlot,
                    deliveryNote,
                    assignedTo: deliveryPerson.name,
                    deliveryPhone: deliveryPerson.phone,
                    dormAddress,
                    createdAt: new Date().toISOString(),
                },
                // 自定义元数据
                customFields: {
                    deliveryTimeSlot: timeSlot,
                    deliveryNote,
                    deliveryPersonId: deliveryPerson.id,
                    deliveryPersonName: deliveryPerson.name,
                    deliveryPersonPhone: deliveryPerson.phone,
                    deliveryStatus: HomeDeliveryStatus.ASSIGNED,
                    deliveryAddress: dormAddress,
                    assignedAt: new Date().toISOString(),
                    deliveredAt: null,
                },
            };
        } catch (error) {
            Logger.error(`创建送货上门发货单失败: ${(error as Error).message}`, 'HomeDeliveryFulfillmentHandler');
            throw new Error(`送货上门发货单创建失败: ${(error as Error).message}`);
        }
    },

    /**
     * 送货上门状态流转处理
     */
    onFulfillmentTransition: async (
        fromState,
        toState,
        data,
    ) => {
        Logger.info(
            `送货上门状态流转 - 发货单: ${data.fulfillment.id}, 从: ${fromState} 到: ${toState}`,
            'HomeDeliveryFulfillmentHandler',
        );
    },
};
