/**
 * 模块：M6-支付集成
 * 文件：GraphQL Schema扩展
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 *
 * 功能说明：
 * 定义微信支付相关的GraphQL类型和接口，包括：
 * - JSAPI调起支付参数类型
 * - 回调响应类型
 * - 支付准备接口
 * - 退款管理接口
 */

/**
 * Shop API Schema扩展
 * 供小程序前端调用的接口
 */
export const shopApiExtensions = /* GraphQL */ `
  # ==========================================
  # JSAPI调起支付参数
  # 小程序调用 wx.requestPayment 时需要的参数
  # ==========================================
  type PaymentPrepareResult {
    """小程序AppID"""
    appId: String!
    """时间戳（秒）"""
    timeStamp: String!
    """随机字符串"""
    nonceStr: String!
    """订单详情扩展字符串，格式：prepay_id=xxx"""
    package: String!
    """签名方式，固定为RSA"""
    signType: String!
    """签名值"""
    paySign: String!
  }

  # ==========================================
  # 回调响应类型
  # ==========================================
  type NotifyResponse {
    """返回状态码，SUCCESS/FAIL"""
    code: String!
    """返回信息"""
    message: String!
  }

  # ==========================================
  # 退款信息类型
  # ==========================================
  type RefundInfo {
    """退款ID"""
    id: ID!
    """商户退款单号"""
    outRefundNo: String!
    """微信支付退款单号"""
    refundId: String
    """退款金额（分）"""
    refundAmount: Int!
    """退款原因"""
    reason: String
    """退款状态"""
    status: String!
    """创建时间"""
    createdAt: DateTime!
    """更新时间"""
    updatedAt: DateTime!
    """退款成功时间"""
    successTime: DateTime
  }

  # ==========================================
  # Query扩展
  # ==========================================
  extend type Query {
    """
    查询退款详情
    仅管理员可调用
    """
    refundDetail(refundId: ID!): RefundInfo
  }

  # ==========================================
  # Mutation扩展
  # ==========================================
  extend type Mutation {
    """
    小程序端调用：获取支付参数
    根据订单ID获取JSAPI调起支付所需参数
    """
    preparePayment(orderId: ID!): PaymentPrepareResult!

    """
    处理微信支付结果通知
    （内部调试用，生产环境走RESTful接口）
    """
    wechatPaymentNotify(
      headers: JSON!
      body: String!
    ): NotifyResponse!

    """
    处理微信退款结果通知
    （内部调试用，生产环境走RESTful接口）
    """
    wechatRefundNotify(
      headers: JSON!
      body: String!
    ): NotifyResponse!

    """
    申请退款
    小程序端发起退款申请
    """
    applyRefund(
      orderId: ID!
      reason: String!
      items: [RefundItemInput!]
    ): RefundInfo!
  }

  # ==========================================
  # Input类型
  # ==========================================
  input RefundItemInput {
    """订单行ID"""
    orderLineId: ID!
    """退款数量"""
    quantity: Int!
    """退款原因"""
    reason: String
  }
`;

/**
 * Admin API Schema扩展
 * 供后台管理系统调用的接口
 */
export const adminApiExtensions = /* GraphQL */ `
  # ==========================================
  # 退款列表结果
  # ==========================================
  type RefundList {
    """退款列表"""
    items: [RefundInfo!]!
    """总数量"""
    totalItems: Int!
  }

  # ==========================================
  # 退款列表查询选项
  # ==========================================
  input RefundListOptions {
    skip: Int
    take: Int
    filter: RefundFilterParameter
    sort: RefundSortParameter
  }

  input RefundFilterParameter {
    outRefundNo: StringOperators
    status: StringOperators
    createdAt: DateOperators
  }

  input RefundSortParameter {
    createdAt: SortOrder
    refundAmount: SortOrder
  }

  # ==========================================
  # Admin Query扩展
  # ==========================================
  extend type Query {
    """
    查询退款列表
    管理员接口
    """
    refunds(options: RefundListOptions): RefundList!

    """
    查询退款详情
    管理员接口
    """
    refund(refundId: ID!): RefundInfo
  }

  # ==========================================
  # Admin Mutation扩展
  # ==========================================
  extend type Mutation {
    """
    处理退款申请（同意/拒绝）
    管理员接口
    """
    processRefund(
      refundId: ID!
      approved: Boolean!
      reason: String
    ): RefundInfo!

    """
    手动发起退款
    管理员接口
    """
    manualRefund(
      orderId: ID!
      amount: Int
      reason: String
    ): RefundInfo!

    """
    查询退款状态
    管理员接口
    """
    queryRefundStatus(refundId: ID!): RefundInfo!
  }
`;
