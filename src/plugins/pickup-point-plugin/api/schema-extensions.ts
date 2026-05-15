/**
 * ============================================================================
 * 模块名称: M5 自提点管理插件 - GraphQL Schema 扩展
 * 模块描述: 定义自提点相关的GraphQL类型、查询和变更
 * 作者: Campus Mall Team
 * 创建日期: 2025-05-13
 * ============================================================================
 */

/**
 * Shop API Schema 扩展
 * 面向小程序端：查询可用自提点列表、查找最近自提点
 */
export const pickupPointShopSchema = `
"""自提点信息"""
type PickupPoint {
  id: ID!
  name: String!
  schoolId: String!
  schoolName: String!
  address: String!
  longitude: Float!
  latitude: Float!
  businessHours: String!
  contactPhone: String
  isActive: Boolean!
  manager: String
  distance: Float  # 计算字段：距离当前位置的公里数
}

extend type Query {
  """查询可用自提点列表（可按学校筛选）"""
  pickupPoints(schoolId: String): [PickupPoint!]!

  """根据位置查找最近的自提点"""
  nearestPickupPoint(latitude: Float!, longitude: Float!): PickupPoint
}
`;

/**
 * Admin API Schema 扩展
 * 面向管理后台：自提点CRUD、按学校筛选、启用/禁用
 */
export const pickupPointAdminSchema = `
"""自提点列表结果"""
type PickupPointList {
  items: [PickupPoint!]!
  totalItems: Int!
}

"""创建自提点输入"""
input CreatePickupPointInput {
  name: String!
  schoolId: String!
  schoolName: String!
  address: String!
  longitude: Float!
  latitude: Float!
  businessHours: String!
  contactPhone: String
  manager: String
}

"""更新自提点输入"""
input UpdatePickupPointInput {
  name: String
  schoolId: String
  schoolName: String
  address: String
  longitude: Float
  latitude: Float
  businessHours: String
  contactPhone: String
  manager: String
  isActive: Boolean
}

"""自提点筛选参数"""
input PickupPointFilterParameter {
  name: StringOperators
  schoolId: StringOperators
  schoolName: StringOperators
  address: StringOperators
  businessHours: StringOperators
  contactPhone: StringOperators
  manager: StringOperators
  isActive: BooleanOperators
  createdAt: DateOperators
  updatedAt: DateOperators
}

"""自提点排序参数"""
input PickupPointSortParameter {
  id: SortOrder
  name: SortOrder
  schoolId: SortOrder
  schoolName: SortOrder
  createdAt: SortOrder
  updatedAt: SortOrder
}

"""自提点列表查询选项"""
input PickupPointListOptions {
  skip: Int
  take: Int
  filter: PickupPointFilterParameter
  sort: PickupPointSortParameter
}

extend type Query {
  """Admin：查询自提点列表（支持分页、筛选、排序）"""
  pickupPointsAdmin(options: PickupPointListOptions): PickupPointList!

  """Admin：根据ID查询自提点"""
  pickupPointAdmin(id: ID!): PickupPoint
}

extend type Mutation {
  """Admin：创建自提点"""
  createPickupPoint(input: CreatePickupPointInput!): PickupPoint!

  """Admin：更新自提点"""
  updatePickupPoint(id: ID!, input: UpdatePickupPointInput!): PickupPoint!

  """Admin：删除自提点"""
  deletePickupPoint(id: ID!): DeletionResponse!

  """Admin：切换自提点启用/禁用状态"""
  togglePickupPointActive(id: ID!): PickupPoint!
}
`;
