/**
 * ============================================================================
 * 模块名: M3 - 订单自定义字段配置
 * 作者: Campus Mall Team
 * 创建日期: 2025-01-15
 * 描述: 定义订单实体的自定义字段扩展，用于存储配送相关信息
 * ============================================================================
 */

import { CustomFields, LanguageCode } from '@vendure/core';

/**
 * 订单自定义字段定义
 * 扩展Vendure内置Order实体，添加校园商城特有的配送字段
 */
export const orderCustomFields: CustomFields['Order'] = [
    /**
     * 配送方式
     * 记录用户选择的配送方式类型
     * 可选值: logistics(物流快递), pickup(到校自提), home_delivery(送货上门)
     */
    {
        name: 'deliveryType',
        type: 'string',
        label: [
            { languageCode: LanguageCode.zh_Hans, value: '配送方式' },
            { languageCode: LanguageCode.en, value: 'Delivery Type' },
        ],
        nullable: true,
        readonly: false,
        ui: { component: 'select-form-input' },
    },

    /**
     * 自提点ID
     * 当配送方式为到校自提时，记录选择的自提点ID
     */
    {
        name: 'pickupPointId',
        type: 'string',
        label: [
            { languageCode: LanguageCode.zh_Hans, value: '自提点ID' },
            { languageCode: LanguageCode.en, value: 'Pickup Point ID' },
        ],
        nullable: true,
        readonly: false,
    },

    /**
     * 自提码
     * 当配送方式为到校自提时，生成6位自提码用于取货验证
     * 由系统自动生成，用户凭此码到自提点取货
     */
    {
        name: 'pickupCode',
        type: 'string',
        label: [
            { languageCode: LanguageCode.zh_Hans, value: '自提码' },
            { languageCode: LanguageCode.en, value: 'Pickup Code' },
        ],
        nullable: true,
        readonly: true, // 只读，由系统生成
    },

    /**
     * 送达时间段
     * 当配送方式为送货上门时，记录用户选择的送达时间段
     * 格式: HH:mm-HH:mm，如 "14:00-16:00"
     */
    {
        name: 'deliveryTimeSlot',
        type: 'string',
        label: [
            { languageCode: LanguageCode.zh_Hans, value: '送达时间段' },
            { languageCode: LanguageCode.en, value: 'Delivery Time Slot' },
        ],
        nullable: true,
        readonly: false,
    },

    /**
     * 关联学生ID
     * 记录该订单关联的学生信息ID
     * 用于确认商品所属学生及宿舍配送地址
     */
    {
        name: 'studentId',
        type: 'string',
        label: [
            { languageCode: LanguageCode.zh_Hans, value: '学生ID' },
            { languageCode: LanguageCode.en, value: 'Student ID' },
        ],
        nullable: true,
        readonly: false,
    },

    /**
     * 配送备注
     * 用户填写的配送备注信息
     * 如：送到宿舍楼下打电话、放在快递柜等
     */
    {
        name: 'deliveryNote',
        type: 'string',
        label: [
            { languageCode: LanguageCode.zh_Hans, value: '配送备注' },
            { languageCode: LanguageCode.en, value: 'Delivery Note' },
        ],
        nullable: true,
        readonly: false,
    },

    /**
     * 配送员ID
     * 当配送方式为送货上门时，记录分配的配送员ID
     * 由系统自动分配
     */
    {
        name: 'deliveryPersonId',
        type: 'string',
        label: [
            { languageCode: LanguageCode.zh_Hans, value: '配送员ID' },
            { languageCode: LanguageCode.en, value: 'Delivery Person ID' },
        ],
        nullable: true,
        readonly: true,
    },

    /**
     * 配送员姓名
     * 当配送方式为送货上门时，记录分配的配送员姓名
     */
    {
        name: 'deliveryPersonName',
        type: 'string',
        label: [
            { languageCode: LanguageCode.zh_Hans, value: '配送员姓名' },
            { languageCode: LanguageCode.en, value: 'Delivery Person Name' },
        ],
        nullable: true,
        readonly: true,
    },

    /**
     * 配送员电话
     * 当配送方式为送货上门时，记录分配的配送员联系电话
     * 用户可通过此电话联系配送员
     */
    {
        name: 'deliveryPersonPhone',
        type: 'string',
        label: [
            { languageCode: LanguageCode.zh_Hans, value: '配送员电话' },
            { languageCode: LanguageCode.en, value: 'Delivery Person Phone' },
        ],
        nullable: true,
        readonly: true,
    },

    /**
     * 物流单号
     * 当配送方式为物流快递时，记录物流跟踪单号
     * 用户可通过此单号查询物流状态
     */
    {
        name: 'logisticsTrackingNumber',
        type: 'string',
        label: [
            { languageCode: LanguageCode.zh_Hans, value: '物流单号' },
            { languageCode: LanguageCode.en, value: 'Logistics Tracking Number' },
        ],
        nullable: true,
        readonly: true,
    },

    /**
     * 物流公司
     * 当配送方式为物流快递时，记录承运物流公司
     */
    {
        name: 'logisticsCarrier',
        type: 'string',
        label: [
            { languageCode: LanguageCode.zh_Hans, value: '物流公司' },
            { languageCode: LanguageCode.en, value: 'Logistics Carrier' },
        ],
        nullable: true,
        readonly: true,
    },

    /**
     * 物流状态
     * 当配送方式为物流快递时，记录当前物流状态
     */
    {
        name: 'logisticsStatus',
        type: 'string',
        label: [
            { languageCode: LanguageCode.zh_Hans, value: '物流状态' },
            { languageCode: LanguageCode.en, value: 'Logistics Status' },
        ],
        nullable: true,
        readonly: true,
    },

    /**
     * 自提过期时间
     * 当配送方式为到校自提时，记录自提码的过期时间
     * 格式: ISO 8601 日期时间字符串
     */
    {
        name: 'pickupExpiryDate',
        type: 'string',
        label: [
            { languageCode: LanguageCode.zh_Hans, value: '自提过期时间' },
            { languageCode: LanguageCode.en, value: 'Pickup Expiry Date' },
        ],
        nullable: true,
        readonly: true,
    },

    /**
     * 自提状态
     * 当配送方式为到校自提时，记录当前自提状态
     * 可选值: Pending(待自提), Ready(待领取), PickedUp(已自提), Expired(已过期)
     */
    {
        name: 'pickupStatus',
        type: 'string',
        label: [
            { languageCode: LanguageCode.zh_Hans, value: '自提状态' },
            { languageCode: LanguageCode.en, value: 'Pickup Status' },
        ],
        nullable: true,
        readonly: true,
    },

    /**
     * 自提时间
     * 当配送方式为到校自提时，记录实际自提时间
     */
    {
        name: 'pickupTime',
        type: 'string',
        label: [
            { languageCode: LanguageCode.zh_Hans, value: '自提时间' },
            { languageCode: LanguageCode.en, value: 'Pickup Time' },
        ],
        nullable: true,
        readonly: true,
    },
];
