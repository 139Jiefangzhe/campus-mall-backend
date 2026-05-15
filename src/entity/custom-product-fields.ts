/**
 * 模块名：商品自定义字段扩展
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 * 描述：通过 Vendure 的自定义字段机制扩展 Product 实体
 *       添加 isNew、tags、deliveryTypes、weeklySales、originalPrice 等字段
 *       这些字段将存储在 product_custom_fields 表中
 */

import { CustomFields, LanguageCode } from '@vendure/core';
import {
  TAG_FREE_SHIPPING,
  TAG_HOT,
  TAG_SPECIAL,
  TAG_NEW,
  TAG_GOOD_REVIEW,
  TAG_DISCOUNT,
  DELIVERY_LOGISTICS,
  DELIVERY_PICKUP,
  DELIVERY_HOME,
} from '../common/constants';

// ============================================
// Product 实体自定义字段配置
// ============================================

/**
 * Product 实体的自定义字段配置数组
 *
 * Vendure 通过自定义字段机制允许开发者在不修改核心源码的情况下
 * 为内置实体（如 Product、Order、Customer 等）添加额外属性。
 *
 * 自定义字段会自动创建对应的数据库列，并在 Admin UI 中显示。
 * 对于复杂类型（如数组），Vendure 使用 JSON 列存储。
 */
export const productCustomFields: CustomFields['Product'] = [
  // ------------------------------------------
  // 新品标记字段
  // ------------------------------------------
  {
    name: 'isNew',
    type: 'boolean',
    defaultValue: false,
    nullable: false,
    // Admin UI 中显示的标签和描述
    label: [
      { languageCode: LanguageCode.zh_CN, value: '新品标记' },
      { languageCode: LanguageCode.en, value: 'New Product' },
    ],
    description: [
      { languageCode: LanguageCode.zh_CN, value: '标记该商品是否为新品' },
      { languageCode: LanguageCode.en, value: 'Mark this product as new arrival' },
    ],
    // 在 Admin UI 列表页中可读取
    readonly: false,
    // 是否公开（Shop API 可访问）
    public: true,
  },

  // ------------------------------------------
  // 商品标签数组字段
  // ------------------------------------------
  {
    name: 'tags',
    type: 'string',
    list: true, // 数组类型，存储为 JSON 数组
    defaultValue: [],
    nullable: true,
    label: [
      { languageCode: LanguageCode.zh_CN, value: '商品标签' },
      { languageCode: LanguageCode.en, value: 'Product Tags' },
    ],
    description: [
      { languageCode: LanguageCode.zh_CN, value: '包邮、热销、特价、新品、好评、满减等标签' },
      { languageCode: LanguageCode.en, value: 'Tags like free shipping, hot, special, etc.' },
    ],
    // 公开字段，允许 Shop API 读取
    public: true,
  },

  // ------------------------------------------
  // 支持的配送方式数组字段
  // ------------------------------------------
  {
    name: 'deliveryTypes',
    type: 'string',
    list: true, // 数组类型
    defaultValue: [DELIVERY_LOGISTICS],
    nullable: true,
    label: [
      { languageCode: LanguageCode.zh_CN, value: '配送方式' },
      { languageCode: LanguageCode.en, value: 'Delivery Types' },
    ],
    description: [
      { languageCode: LanguageCode.zh_CN, value: '支持的配送方式：物流快递、到校自提、送货上门' },
      { languageCode: LanguageCode.en, value: 'Supported delivery methods' },
    ],
    public: true,
  },

  // ------------------------------------------
  // 周销量字段
  // ------------------------------------------
  {
    name: 'weeklySales',
    type: 'int',
    defaultValue: 0,
    nullable: false,
    label: [
      { languageCode: LanguageCode.zh_CN, value: '周销量' },
      { languageCode: LanguageCode.en, value: 'Weekly Sales' },
    ],
    description: [
      { languageCode: LanguageCode.zh_CN, value: '最近一周的销量统计，用于热销排行' },
      { languageCode: LanguageCode.en, value: 'Weekly sales count for hot ranking' },
    ],
    public: true,
  },

  // ------------------------------------------
  // 原价字段（用于显示划线价）
  // ------------------------------------------
  {
    name: 'originalPrice',
    type: 'int',
    defaultValue: 0,
    nullable: false,
    label: [
      { languageCode: LanguageCode.zh_CN, value: '原价' },
      { languageCode: LanguageCode.en, value: 'Original Price' },
    ],
    description: [
      { languageCode: LanguageCode.zh_CN, value: '商品原价（单位：分），用于显示划线价' },
      { languageCode: LanguageCode.en, value: 'Original price in cents for strikethrough display' },
    ],
    public: true,
  },
];

// ============================================
// ProductVariant 实体的自定义字段配置
// ============================================

/**
 * ProductVariant 实体的自定义字段配置
 * 扩展商品变体的字段
 */
export const productVariantCustomFields: CustomFields['ProductVariant'] = [
  // SKU 级别的周销量统计
  {
    name: 'variantWeeklySales',
    type: 'int',
    defaultValue: 0,
    nullable: false,
    label: [
      { languageCode: LanguageCode.zh_CN, value: '变体周销量' },
      { languageCode: LanguageCode.en, value: 'Variant Weekly Sales' },
    ],
    description: [
      { languageCode: LanguageCode.zh_CN, value: '该 SKU 变体的周销量统计' },
      { languageCode: LanguageCode.en, value: 'Weekly sales for this variant SKU' },
    ],
    public: true,
  },
];
