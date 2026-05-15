/**
 * ============================================================================
 * 模块名: M3 - GraphQL Schema 扩展
 * 作者: Campus Mall Team
 * 创建日期: 2025-01-15
 * 描述: 扩展Vendure的GraphQL Schema，添加订单配送和退款相关的类型和字段
 * ============================================================================
 */

import gql from 'graphql-tag';

/**
 * Shop API GraphQL Schema 扩展
 * 面向小程序端用户的查询和变更
 */
export const shopSchemaExtensions = gql`
    # ============================================================================
    # 类型扩展
    # ============================================================================

    """
    扩展Vendure内置Order类型，添加配送相关字段
    """
    extend type Order {
        """配送方式：logistics(物流快递), pickup(到校自提), home_delivery(送货上门)"""
        deliveryType: String

        """自提码（仅自提订单有效）"""
        pickupCode: String

        """自提点ID（仅自提订单有效）"""
        pickupPointId: ID

        """送达时间段（仅送货上门订单有效）"""
        deliveryTimeSlot: String

        """关联学生ID"""
        studentId: ID

        """配送备注"""
        deliveryNote: String

        """物流单号（仅物流快递订单有效）"""
        logisticsTrackingNumber: String

        """物流公司（仅物流快递订单有效）"""
        logisticsCarrier: String

        """物流状态（仅物流快递订单有效）"""
        logisticsStatus: String

        """自提过期时间（仅自提订单有效）"""
        pickupExpiryDate: String

        """自提状态（仅自提订单有效）"""
        pickupStatus: String

        """配送员姓名（仅送货上门订单有效）"""
        deliveryPersonName: String

        """配送员电话（仅送货上门订单有效）"""
        deliveryPersonPhone: String

        """当前退款状态"""
        refundStatus: String

        """退款金额（分）"""
        refundAmount: Int
    }

    # ============================================================================
    # 退款相关类型
    # ============================================================================

    """退款结果"""
    type RefundResult {
        """是否成功"""
        success: Boolean!

        """退款记录ID"""
        refundId: ID

        """商户退款单号"""
        outRefundNo: String

        """退款金额（分）"""
        amount: Int

        """退款状态"""
        status: String

        """结果信息"""
        message: String
    }

    # ============================================================================
    # 输入类型
    # ============================================================================

    """退款申请输入"""
    input RefundInput {
        """订单ID（必填）"""
        orderId: ID!

        """退款原因（必填）"""
        reason: String!

        """退款金额（分），不传则全额退款"""
        amount: Int
    }

    """取消订单输入"""
    input CancelOrderInput {
        """订单ID（必填）"""
        orderId: ID!

        """取消原因"""
        reason: String
    }

    # ============================================================================
    # Query 扩展
    # ============================================================================

    extend type Query {
        """
        查询我的退款记录列表
        """
        myRefunds: [RefundRecord!]!

        """
        查询退款详情
        """
        refundDetail(refundId: ID!): RefundRecord
    }

    """退款记录"""
    type RefundRecord {
        id: ID!
        orderId: ID!
        orderCode: String!
        outRefundNo: String!
        amount: Int!
        totalAmount: Int!
        reason: String!
        status: String!
        createdAt: DateTime!
        updatedAt: DateTime!
        completedAt: DateTime
    }

    # ============================================================================
    # Mutation 扩展
    # ============================================================================

    extend type Mutation {
        """
        取消订单
        只能取消未支付或待支付的订单
        """
        cancelOrder(input: CancelOrderInput!): Order!

        """
        申请退款
        已支付订单可申请退款，支持部分退款和全额退款
        """
        applyRefund(input: RefundInput!): RefundResult!
    }
`;

/**
 * Admin API GraphQL Schema 扩展
 * 面向后台管理系统的查询和变更
 */
export const adminSchemaExtensions = gql`
    # ============================================================================
    # 类型扩展
    # ============================================================================

    """扩展Admin Order类型"""
    extend type Order {
        """配送方式"""
        deliveryType: String

        """自提码"""
        pickupCode: String

        """自提点ID"""
        pickupPointId: ID

        """送达时间段"""
        deliveryTimeSlot: String

        """关联学生ID"""
        studentId: ID

        """物流单号"""
        logisticsTrackingNumber: String

        """物流状态"""
        logisticsStatus: String

        """配送员信息"""
        deliveryPerson: DeliveryPersonInfo

        """自提状态"""
        pickupStatus: String
    }

    """配送员信息"""
    type DeliveryPersonInfo {
        id: String
        name: String
        phone: String
    }

    # ============================================================================
    # 退款管理类型
    # ============================================================================

    """退款列表"""
    type RefundList {
        items: [AdminRefundRecord!]!
        totalItems: Int!
    }

    """退款记录（管理端）"""
    type AdminRefundRecord {
        id: ID!
        orderId: ID!
        orderCode: String!
        customerName: String
        paymentId: ID!
        outRefundNo: String!
        outTradeNo: String!
        transactionId: String
        amount: Int!
        totalAmount: Int!
        reason: String!
        status: String!
        refundChannel: String
        userReceivedAccount: String
        createdAt: DateTime!
        updatedAt: DateTime!
        completedAt: DateTime
    }

    """退款统计"""
    type RefundStatistics {
        totalCount: Int!
        pendingCount: Int!
        successCount: Int!
        failedCount: Int!
        totalAmount: Int!
    }

    # ============================================================================
    # 配送单管理类型
    # ============================================================================

    """配送单列表"""
    type FulfillmentList {
        items: [DeliveryFulfillment!]!
        totalItems: Int!
    }

    """配送单详情"""
    type DeliveryFulfillment {
        id: ID!
        orderId: ID!
        orderCode: String!
        handlerCode: String!
        handlerDescription: String
        status: String!
        trackingData: String
        customFields: String
        createdAt: DateTime!
        updatedAt: DateTime!
    }

    """处理退款输入"""
    input ProcessRefundInput {
        """退款记录ID"""
        refundId: ID!

        """处理方式：approve(同意), reject(拒绝)"""
        action: String!

        """拒绝原因（拒绝时必填）"""
        rejectReason: String
    }

    """更新物流信息输入"""
    input UpdateLogisticsInput {
        """发货单ID"""
        fulfillmentId: ID!

        """物流单号"""
        trackingNumber: String

        """物流公司"""
        carrier: String

        """物流状态"""
        status: String
    }

    # ============================================================================
    # Query 扩展（管理端）
    # ============================================================================

    extend type Query {
        """
        查询退款申请列表
        """
        refundsAdmin(
            options: RefundListOptions
        ): RefundList!

        """
        查询退款详情
        """
        refundAdmin(refundId: ID!): AdminRefundRecord

        """
        查询退款统计
        """
        refundStatistics: RefundStatistics!

        """
        查询配送单列表
        """
        fulfillmentsAdmin(
            options: FulfillmentListOptions
        ): FulfillmentList!

        """
        查询配送单详情
        """
        fulfillmentAdmin(fulfillmentId: ID!): DeliveryFulfillment
    }

    """退款列表查询选项"""
    input RefundListOptions {
        skip: Int
        take: Int
        sort: RefundSortParameter
        filter: RefundFilterParameter
    }

    """退款排序参数"""
    input RefundSortParameter {
        id: SortOrder
        createdAt: SortOrder
        amount: SortOrder
        status: SortOrder
    }

    """退款过滤参数"""
    input RefundFilterParameter {
        status: StringOperators
        orderCode: StringOperators
        createdAt: DateOperators
    }

    """配送单列表查询选项"""
    input FulfillmentListOptions {
        skip: Int
        take: Int
        sort: FulfillmentSortParameter
        filter: FulfillmentFilterParameter
    }

    """配送单排序参数"""
    input FulfillmentSortParameter {
        id: SortOrder
        createdAt: SortOrder
        status: SortOrder
    }

    """配送单过滤参数"""
    input FulfillmentFilterParameter {
        status: StringOperators
        handlerCode: StringOperators
        orderCode: StringOperators
    }

    # ============================================================================
    # Mutation 扩展（管理端）
    # ============================================================================

    extend type Mutation {
        """
        处理退款申请（同意/拒绝）
        """
        processRefund(input: ProcessRefundInput!): AdminRefundRecord!

        """
        更新物流信息
        """
        updateLogistics(input: UpdateLogisticsInput!): DeliveryFulfillment!

        """
        手动分配配送员
        """
        assignDeliveryPerson(
            fulfillmentId: ID!,
            personId: String!,
            personName: String!,
            personPhone: String!
        ): DeliveryFulfillment!

        """
        确认自提完成
        """
        confirmPickup(fulfillmentId: ID!): DeliveryFulfillment!
    }
`;
