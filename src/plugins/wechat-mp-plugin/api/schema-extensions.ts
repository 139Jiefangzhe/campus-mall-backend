/**
 * 模块：M7-微信小程序API
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 * 文件说明：GraphQL Schema扩展定义
 * 功能：定义微信小程序所需的全部GraphQL类型、查询和变更
 */

import gql from 'graphql-tag';

/**
 * Shop API GraphQL Schema扩展
 */
export const shopApiExtensions = gql`
  # ==================== 枚举定义 ====================

  """优惠券状态筛选"""
  enum CouponStatusFilter {
    UNUSED
    USED
    EXPIRED
  }

  # ==================== 微信登录 ====================

  """微信登录结果"""
  type WechatLoginResult {
    """Access Token"""
    token: String!
    """Refresh Token"""
    refreshToken: String!
    """Token过期时间(秒)"""
    expiresIn: Int!
    """客户信息"""
    customer: Customer
  }

  extend type Mutation {
    """微信小程序登录"""
    wechatLogin(code: String!): WechatLoginResult!

    """刷新微信登录Token"""
    wechatLoginRefresh(refreshToken: String!): WechatLoginResult!
  }

  # ==================== 购物车 ====================

  """购物车商品选择状态"""
  type CartItemSelection {
    """订单行ID"""
    lineId: ID!
    """是否选中"""
    selected: Boolean!
  }

  extend type Mutation {
    """选中/取消选中购物车商品"""
    toggleCartItemSelection(lineId: ID!, selected: Boolean!): Order!

    """全选/取消全选购物车商品"""
    toggleCartAllSelection(selected: Boolean!): Order!
  }

  # ==================== 订单 ====================

  """创建小程序订单输入"""
  input CreateShopOrderInput {
    """关联学生ID"""
    studentId: ID
    """配送类型: logistics-物流, pickup-自提, home_delivery-送货上门"""
    deliveryType: String!
    """自提点ID"""
    pickupPointId: ID
    """配送时间段"""
    deliveryTimeSlot: String
    """优惠券码"""
    couponCode: String
    """订单备注"""
    note: String
  }

  extend type Order {
    """关联学生"""
    student: Student
    """自提点"""
    pickupPoint: PickupPoint
    """自提码"""
    pickupCode: String
    """配送类型"""
    deliveryType: String
    """配送时间段"""
    deliveryTimeSlot: String
  }

  extend type Mutation {
    """创建小程序订单"""
    createShopOrder(input: CreateShopOrderInput!): Order!

    """取消订单"""
    cancelShopOrder(orderId: ID!): Order!

    """确认收货"""
    confirmReceipt(orderId: ID!): Order!
  }

  # ==================== 优惠券 ====================

  """优惠券"""
  type Coupon {
    id: ID!
    name: String!
    code: String!
    type: String!
    value: Int!
    minOrderAmount: Int!
    scope: String!
    validFrom: DateTime!
    validTo: DateTime!
    isActive: Boolean!
  }

  """用户优惠券"""
  type CustomerCoupon {
    id: ID!
    coupon: Coupon!
    status: String!
    claimedAt: DateTime
    usedAt: DateTime
    validFrom: DateTime!
    validTo: DateTime!
  }

  extend type Query {
    """我的优惠券"""
    myCoupons(status: CouponStatusFilter): [CustomerCoupon!]!

    """可用优惠券"""
    availableCoupons(orderTotal: Int): [Coupon!]!
  }

  extend type Mutation {
    """领取优惠券"""
    claimCoupon(couponId: ID!): CustomerCoupon!
  }

  # ==================== 积分 ====================

  """积分信息"""
  type PointInfo {
    """当前余额"""
    balance: Int!
    """累计获得"""
    totalEarned: Int!
    """累计消费"""
    totalConsumed: Int!
  }

  """积分记录"""
  type PointRecord {
    id: ID!
    """变动数量（正数增加，负数减少）"""
    amount: Int!
    """变动后余额"""
    balance: Int!
    """变动类型"""
    type: String!
    """来源描述"""
    source: String!
    """关联订单ID"""
    orderId: ID
    """创建时间"""
    createdAt: DateTime!
  }

  extend type Query {
    """我的积分信息"""
    myPoints: PointInfo!

    """积分明细"""
    pointRecords(skip: Int, take: Int): [PointRecord!]!
  }

  extend type Mutation {
    """积分兑换抵扣"""
    exchangePoints(orderId: ID!, points: Int!): Order!
  }
`;

/**
 * Admin API GraphQL Schema扩展
 */
export const adminApiExtensions = gql`
  """优惠券列表"""
  type CouponList {
    items: [Coupon!]!
    totalItems: Int!
  }

  """创建优惠券输入"""
  input CreateCouponInput {
    name: String!
    code: String!
    type: String!
    value: Int!
    minOrderAmount: Int
    scope: String!
    scopeTarget: String
    totalQuantity: Int
    perUserLimit: Int
    validFrom: DateTime!
    validTo: DateTime!
  }

  """更新优惠券输入"""
  input UpdateCouponInput {
    name: String
    type: String
    value: Int
    minOrderAmount: Int
    scope: String
    scopeTarget: String
    totalQuantity: Int
    perUserLimit: Int
    validFrom: DateTime
    validTo: DateTime
    isActive: Boolean
  }

  """积分规则"""
  type PointRule {
    id: ID!
    name: String!
    type: String!
    ratio: Float!
    description: String
    isActive: Boolean!
    dailyLimit: Int!
  }

  """积分规则列表"""
  type PointRuleList {
    items: [PointRule!]!
    totalItems: Int!
  }

  """创建积分规则输入"""
  input CreatePointRuleInput {
    name: String!
    type: String!
    ratio: Float!
    description: String
    dailyLimit: Int
  }

  """更新积分规则输入"""
  input UpdatePointRuleInput {
    name: String
    type: String
    ratio: Float
    description: String
    isActive: Boolean
    dailyLimit: Int
  }

  extend type Query {
    """优惠券列表（管理端）"""
    couponsAdmin(skip: Int, take: Int, isActive: Boolean): CouponList!

    """优惠券详情（管理端）"""
    couponAdmin(id: ID!): Coupon

    """积分规则列表（管理端）"""
    pointRulesAdmin: PointRuleList!

    """积分规则详情（管理端）"""
    pointRuleAdmin(id: ID!): PointRule
  }

  extend type Mutation {
    """创建优惠券"""
    createCoupon(input: CreateCouponInput!): Coupon!

    """更新优惠券"""
    updateCoupon(id: ID!, input: UpdateCouponInput!): Coupon!

    """删除优惠券"""
    deleteCoupon(id: ID!): Boolean!

    """切换优惠券启用状态"""
    toggleCouponActive(id: ID!): Coupon!

    """创建积分规则"""
    createPointRule(input: CreatePointRuleInput!): PointRule!

    """更新积分规则"""
    updatePointRule(id: ID!, input: UpdatePointRuleInput!): PointRule!

    """删除积分规则"""
    deletePointRule(id: ID!): Boolean!
  }
`;
