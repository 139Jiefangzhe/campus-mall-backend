"use strict";
/**
 * 模块名：商品扩展 GraphQL Schema 定义
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 * 描述：定义商品扩展模块的 GraphQL Schema 扩展
 *       包括 Shop API 的查询和 Admin API 的管理接口
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.schemaExtensions = exports.adminSchemaExtensions = exports.shopSchemaExtensions = void 0;
const graphql_tag_1 = require("graphql-tag");
// ============================================
// Shop API GraphQL Schema 扩展
// ============================================
/**
 * Shop API Schema 扩展字符串
 * 为小程序端提供商品筛选、搜索、榜单等查询能力
 */
exports.shopSchemaExtensions = (0, graphql_tag_1.gql) `
  # ============================================
  # 扩展查询类型
  # ============================================
  extend type Query {
    # 按分类 ID 筛选商品列表
    productsByCategory(
      categoryId: ID!
      options: ProductListOptions
    ): ProductList!

    # 按标签筛选商品列表
    productsByTag(tag: String!, options: ProductListOptions): ProductList!

    # 搜索商品（名称模糊匹配）
    searchProducts(
      keyword: String!
      options: ProductListOptions
    ): ProductList!

    # 热销榜单查询
    hotProducts(limit: Int = 10): [Product!]!

    # 新品推荐查询
    newProducts(limit: Int = 10): [Product!]!
  }

  # ============================================
  # 扩展 Product 类型（添加自定义字段）
  # ============================================
  extend type Product {
    # 新品标记
    isNew: Boolean!
    # 商品标签数组
    tags: [String!]!
    # 支持的配送方式
    deliveryTypes: [String!]!
    # 周销量统计
    weeklySales: Int!
    # 原价（用于显示划线价）
    originalPrice: Int!
  }

  # ============================================
  # 扩展 ProductVariant 类型
  # ============================================
  extend type ProductVariant {
    variantWeeklySales: Int!
  }

  # ============================================
  # 商品筛选输入类型
  # ============================================
  input ProductFilterInput {
    # 按分类筛选
    categoryId: ID
    # 按标签筛选
    tag: String
    # 价格范围 - 最低价格（分）
    minPrice: Int
    # 价格范围 - 最高价格（分）
    maxPrice: Int
    # 是否仅新品
    onlyNew: Boolean
    # 配送方式筛选
    deliveryType: String
    # 关键字搜索（名称模糊匹配）
    keyword: String
  }

  # ============================================
  # 商品排序输入类型
  # ============================================
  enum ProductSortField {
    # 按名称排序
    name
    # 按价格排序
    price
    # 按周销量排序
    weeklySales
    # 按创建时间排序
    createdAt
  }

  input ProductSortInput {
    field: ProductSortField!
    direction: SortDirection!
  }

  enum SortDirection {
    ASC
    DESC
  }
`;
// ============================================
// Admin API GraphQL Schema 扩展
// ============================================
/**
 * Admin API Schema 扩展字符串
 * 为管理后台提供商品批量操作、销量统计等管理接口
 */
exports.adminSchemaExtensions = (0, graphql_tag_1.gql) `
  # ============================================
  # 扩展 Admin Query 类型
  # ============================================
  extend type Query {
    # 批量获取商品自定义字段详情
    productCustomFieldsDetail(productIds: [ID!]!): [ProductCustomFieldsDetail!]!

    # 按标签统计商品数量
    productCountByTag: [TagCount!]!

    # 商品销量统计报表
    productSalesReport(
      startDate: DateTime!
      endDate: DateTime!
    ): [ProductSalesReportItem!]!
  }

  # ============================================
  # 扩展 Admin Mutation 类型
  # ============================================
  extend type Mutation {
    # 批量更新商品标签
    batchUpdateProductTags(
      productIds: [ID!]!
      tags: [String!]!
      operation: BatchOperationType!
    ): BatchOperationResult!

    # 批量设置新品标记
    batchSetNewFlag(productIds: [ID!]!, isNew: Boolean!): BatchOperationResult!

    # 更新商品周销量（手动调整）
    updateWeeklySales(productId: ID!, weeklySales: Int!): Product!

    # 批量更新商品配送方式
    batchUpdateDeliveryTypes(
      productIds: [ID!]!
      deliveryTypes: [String!]!
    ): BatchOperationResult!
  }

  # ============================================
  # Admin 自定义类型定义
  # ============================================

  # 商品自定义字段详情
  type ProductCustomFieldsDetail {
    productId: ID!
    productName: String!
    isNew: Boolean!
    tags: [String!]!
    deliveryTypes: [String!]!
    weeklySales: Int!
    originalPrice: Int!
  }

  # 标签统计项
  type TagCount {
    tag: String!
    count: Int!
    label: String!
  }

  # 销量报表项
  type ProductSalesReportItem {
    productId: ID!
    productName: String!
    weeklySales: Int!
    totalSales: Int!
    revenue: Int!
  }

  # 批量操作类型枚举
  enum BatchOperationType {
    # 添加标签
    ADD
    # 移除标签
    REMOVE
    # 替换标签
    REPLACE
  }

  # 批量操作结果
  type BatchOperationResult {
    success: Boolean!
    affectedCount: Int!
    message: String!
    failedIds: [ID!]
  }
`;
// ============================================
// 合并的 Schema 导出
// ============================================
/**
 * 所有 Schema 扩展的集合
 * 用于在插件中注册
 */
exports.schemaExtensions = {
    shop: exports.shopSchemaExtensions,
    admin: exports.adminSchemaExtensions,
};
