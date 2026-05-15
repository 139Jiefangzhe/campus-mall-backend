/**
 * ============================================================================
 * 模块名: 枚举定义
 * 作者: Campus Mall Team
 * 创建日期: 2024-01-15
 * 描述: 校园商城全局枚举定义，包括配送方式、商品标签、优惠券、
 *       积分、订单状态、自提状态等核心业务枚举
 * ============================================================================
 */

/**
 * 配送方式枚举
 * 校园商城支持三种配送方式，满足不同场景需求
 */
export enum DeliveryType {
  /** 物流快递 - 标准快递配送到校 */
  LOGISTICS = 'logistics',
  /** 到校自提 - 到指定自提点取货 */
  PICKUP = 'pickup',
  /** 送货上门 - 直接送货到宿舍 */
  HOME_DELIVERY = 'home_delivery',
}

/**
 * 商品标签枚举
 * 定义商品可以拥有的标签类型
 */
export enum ProductTag {
  /** 包邮 */
  FREE_SHIPPING = 'free_shipping',
  /** 热销 */
  HOT = 'hot',
  /** 特价 */
  SPECIAL = 'special',
  /** 新品 */
  NEW = 'new',
  /** 好评 */
  GOOD_REVIEW = 'good_review',
  /** 满减 */
  DISCOUNT = 'discount',
}

/**
 * 订单配送类型枚举
 * 定义订单的配送方式
 */
export enum OrderDeliveryType {
  /** 物流快递 */
  LOGISTICS = 'logistics',
  /** 到校自提 */
  PICKUP = 'pickup',
  /** 送货上门 */
  HOME_DELIVERY = 'home_delivery',
}

/**
 * 优惠券类型枚举
 */
export enum CouponType {
  /** 满减券 - 满一定金额减固定金额 */
  FULL_REDUCTION = 'full_reduction',
  /** 折扣券 - 按比例折扣 */
  DISCOUNT = 'discount',
}

/**
 * 优惠券适用范围枚举
 */
export enum CouponScope {
  /** 全平台通用 */
  ALL = 'all',
  /** 指定品类可用 */
  CATEGORY = 'category',
  /** 指定商品可用 */
  PRODUCT = 'product',
}

/**
 * 用户优惠券状态枚举
 */
export enum CouponStatus {
  /** 未使用 */
  UNUSED = 'unused',
  /** 已使用 */
  USED = 'used',
  /** 已过期 */
  EXPIRED = 'expired',
}

/**
 * 积分变动类型枚举
 */
export enum PointType {
  /** 获得积分（如购物、签到） */
  EARN = 'earn',
  /** 消费积分（如抵扣订单金额） */
  CONSUME = 'consume',
  /** 退还积分（如订单退款） */
  REFUND = 'refund',
}

/**
 * 积分规则类型枚举
 */
export enum PointRuleType {
  /** 订单积分规则 */
  ORDER = 'order',
  /** 签到积分规则 */
  SIGNIN = 'signin',
  /** 积分兑换规则 */
  EXCHANGE = 'exchange',
}

/**
 * 订单状态枚举（基于Vendure原生状态扩展）
 * 参考Vendure OrderState: AddingItems, ArrangingPayment, PaymentAuthorized, PaymentSettled, Shipped, Delivered, Cancelled, Refunding, Refunded
 */
export enum OrderStatus {
  /** 加购中 */
  ADDING_ITEMS = 'AddingItems',
  /** 待支付 */
  ARRANGING_PAYMENT = 'ArrangingPayment',
  /** 支付已授权 */
  PAYMENT_AUTHORIZED = 'PaymentAuthorized',
  /** 支付已结算 */
  PAYMENT_SETTLED = 'PaymentSettled',
  /** 已发货 */
  SHIPPED = 'Shipped',
  /** 已送达/已自提 */
  DELIVERED = 'Delivered',
  /** 已取消 */
  CANCELLED = 'Cancelled',
  /** 退款中 */
  REFUNDING = 'Refunding',
  /** 已退款 */
  REFUNDED = 'Refunded',
}

/**
 * 自提订单子状态枚举
 * 用于细化自提订单的状态流转
 */
export enum PickupOrderStatus {
  /** 待备货 */
  PENDING_PREPARATION = 'pending_preparation',
  /** 备货中 */
  PREPARING = 'preparing',
  /** 待自提 */
  WAITING_PICKUP = 'waiting_pickup',
  /** 已自提 */
  PICKED_UP = 'picked_up',
  /** 已超时 */
  EXPIRED = 'expired',
}

/**
 * 送货上门订单子状态枚举
 */
export enum HomeDeliveryStatus {
  /** 待分配 */
  PENDING_ASSIGNMENT = 'pending_assignment',
  /** 待取货 */
  WAITING_COLLECTION = 'waiting_collection',
  /** 配送中 */
  DELIVERING = 'delivering',
  /** 已送达 */
  DELIVERED = 'delivered',
}

/**
 * 学生与家长的亲属关系枚举
 */
export enum ParentRelation {
  /** 父亲 */
  FATHER = 'father',
  /** 母亲 */
  MOTHER = 'mother',
  /** 其他 */
  OTHER = 'other',
}

/**
 * 微信支付状态枚举
 */
export enum WechatPaymentStatus {
  /** 未支付 */
  NOT_PAY = 'NOTPAY',
  /** 已支付 */
  SUCCESS = 'SUCCESS',
  /** 已关闭 */
  CLOSED = 'CLOSED',
  /** 支付中 */
  USERPAYING = 'USERPAYING',
  /** 支付失败 */
  PAY_ERROR = 'PAYERROR',
}

/**
 * 微信发货状态枚举
 */
export enum WechatShippingStatus {
  /** 未发货 */
  NOT_SHIPPED = 'NOT_SHIPPED',
  /** 已发货 */
  SHIPPED = 'SHIPPED',
  /** 确认收货 */
  CONFIRMED = 'CONFIRMED',
}

/**
 * 支付方式枚举
 */
export enum PaymentMethod {
  /** 微信支付 */
  WECHAT_PAY = 'wechat_pay',
  /** 积分抵扣 */
  POINT_PAY = 'point_pay',
  /** 组合支付 */
  COMBINED = 'combined',
}
