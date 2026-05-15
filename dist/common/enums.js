"use strict";
/**
 * ============================================================================
 * 模块名: 枚举定义
 * 作者: Campus Mall Team
 * 创建日期: 2024-01-15
 * 描述: 校园商城全局枚举定义，包括配送方式、商品标签、优惠券、
 *       积分、订单状态、自提状态等核心业务枚举
 * ============================================================================
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentMethod = exports.WechatShippingStatus = exports.WechatPaymentStatus = exports.ParentRelation = exports.HomeDeliveryStatus = exports.PickupOrderStatus = exports.OrderStatus = exports.PointRuleType = exports.PointType = exports.CouponStatus = exports.CouponScope = exports.CouponType = exports.OrderDeliveryType = exports.ProductTag = exports.DeliveryType = void 0;
/**
 * 配送方式枚举
 * 校园商城支持三种配送方式，满足不同场景需求
 */
var DeliveryType;
(function (DeliveryType) {
    /** 物流快递 - 标准快递配送到校 */
    DeliveryType["LOGISTICS"] = "logistics";
    /** 到校自提 - 到指定自提点取货 */
    DeliveryType["PICKUP"] = "pickup";
    /** 送货上门 - 直接送货到宿舍 */
    DeliveryType["HOME_DELIVERY"] = "home_delivery";
})(DeliveryType || (exports.DeliveryType = DeliveryType = {}));
/**
 * 商品标签枚举
 * 定义商品可以拥有的标签类型
 */
var ProductTag;
(function (ProductTag) {
    /** 包邮 */
    ProductTag["FREE_SHIPPING"] = "free_shipping";
    /** 热销 */
    ProductTag["HOT"] = "hot";
    /** 特价 */
    ProductTag["SPECIAL"] = "special";
    /** 新品 */
    ProductTag["NEW"] = "new";
    /** 好评 */
    ProductTag["GOOD_REVIEW"] = "good_review";
    /** 满减 */
    ProductTag["DISCOUNT"] = "discount";
})(ProductTag || (exports.ProductTag = ProductTag = {}));
/**
 * 订单配送类型枚举
 * 定义订单的配送方式
 */
var OrderDeliveryType;
(function (OrderDeliveryType) {
    /** 物流快递 */
    OrderDeliveryType["LOGISTICS"] = "logistics";
    /** 到校自提 */
    OrderDeliveryType["PICKUP"] = "pickup";
    /** 送货上门 */
    OrderDeliveryType["HOME_DELIVERY"] = "home_delivery";
})(OrderDeliveryType || (exports.OrderDeliveryType = OrderDeliveryType = {}));
/**
 * 优惠券类型枚举
 */
var CouponType;
(function (CouponType) {
    /** 满减券 - 满一定金额减固定金额 */
    CouponType["FULL_REDUCTION"] = "full_reduction";
    /** 折扣券 - 按比例折扣 */
    CouponType["DISCOUNT"] = "discount";
})(CouponType || (exports.CouponType = CouponType = {}));
/**
 * 优惠券适用范围枚举
 */
var CouponScope;
(function (CouponScope) {
    /** 全平台通用 */
    CouponScope["ALL"] = "all";
    /** 指定品类可用 */
    CouponScope["CATEGORY"] = "category";
    /** 指定商品可用 */
    CouponScope["PRODUCT"] = "product";
})(CouponScope || (exports.CouponScope = CouponScope = {}));
/**
 * 用户优惠券状态枚举
 */
var CouponStatus;
(function (CouponStatus) {
    /** 未使用 */
    CouponStatus["UNUSED"] = "unused";
    /** 已使用 */
    CouponStatus["USED"] = "used";
    /** 已过期 */
    CouponStatus["EXPIRED"] = "expired";
})(CouponStatus || (exports.CouponStatus = CouponStatus = {}));
/**
 * 积分变动类型枚举
 */
var PointType;
(function (PointType) {
    /** 获得积分（如购物、签到） */
    PointType["EARN"] = "earn";
    /** 消费积分（如抵扣订单金额） */
    PointType["CONSUME"] = "consume";
    /** 退还积分（如订单退款） */
    PointType["REFUND"] = "refund";
})(PointType || (exports.PointType = PointType = {}));
/**
 * 积分规则类型枚举
 */
var PointRuleType;
(function (PointRuleType) {
    /** 订单积分规则 */
    PointRuleType["ORDER"] = "order";
    /** 签到积分规则 */
    PointRuleType["SIGNIN"] = "signin";
    /** 积分兑换规则 */
    PointRuleType["EXCHANGE"] = "exchange";
})(PointRuleType || (exports.PointRuleType = PointRuleType = {}));
/**
 * 订单状态枚举（基于Vendure原生状态扩展）
 * 参考Vendure OrderState: AddingItems, ArrangingPayment, PaymentAuthorized, PaymentSettled, Shipped, Delivered, Cancelled, Refunding, Refunded
 */
var OrderStatus;
(function (OrderStatus) {
    /** 加购中 */
    OrderStatus["ADDING_ITEMS"] = "AddingItems";
    /** 待支付 */
    OrderStatus["ARRANGING_PAYMENT"] = "ArrangingPayment";
    /** 支付已授权 */
    OrderStatus["PAYMENT_AUTHORIZED"] = "PaymentAuthorized";
    /** 支付已结算 */
    OrderStatus["PAYMENT_SETTLED"] = "PaymentSettled";
    /** 已发货 */
    OrderStatus["SHIPPED"] = "Shipped";
    /** 已送达/已自提 */
    OrderStatus["DELIVERED"] = "Delivered";
    /** 已取消 */
    OrderStatus["CANCELLED"] = "Cancelled";
    /** 退款中 */
    OrderStatus["REFUNDING"] = "Refunding";
    /** 已退款 */
    OrderStatus["REFUNDED"] = "Refunded";
})(OrderStatus || (exports.OrderStatus = OrderStatus = {}));
/**
 * 自提订单子状态枚举
 * 用于细化自提订单的状态流转
 */
var PickupOrderStatus;
(function (PickupOrderStatus) {
    /** 待备货 */
    PickupOrderStatus["PENDING_PREPARATION"] = "pending_preparation";
    /** 备货中 */
    PickupOrderStatus["PREPARING"] = "preparing";
    /** 待自提 */
    PickupOrderStatus["WAITING_PICKUP"] = "waiting_pickup";
    /** 已自提 */
    PickupOrderStatus["PICKED_UP"] = "picked_up";
    /** 已超时 */
    PickupOrderStatus["EXPIRED"] = "expired";
})(PickupOrderStatus || (exports.PickupOrderStatus = PickupOrderStatus = {}));
/**
 * 送货上门订单子状态枚举
 */
var HomeDeliveryStatus;
(function (HomeDeliveryStatus) {
    /** 待分配 */
    HomeDeliveryStatus["PENDING_ASSIGNMENT"] = "pending_assignment";
    /** 待取货 */
    HomeDeliveryStatus["WAITING_COLLECTION"] = "waiting_collection";
    /** 配送中 */
    HomeDeliveryStatus["DELIVERING"] = "delivering";
    /** 已送达 */
    HomeDeliveryStatus["DELIVERED"] = "delivered";
})(HomeDeliveryStatus || (exports.HomeDeliveryStatus = HomeDeliveryStatus = {}));
/**
 * 学生与家长的亲属关系枚举
 */
var ParentRelation;
(function (ParentRelation) {
    /** 父亲 */
    ParentRelation["FATHER"] = "father";
    /** 母亲 */
    ParentRelation["MOTHER"] = "mother";
    /** 其他 */
    ParentRelation["OTHER"] = "other";
})(ParentRelation || (exports.ParentRelation = ParentRelation = {}));
/**
 * 微信支付状态枚举
 */
var WechatPaymentStatus;
(function (WechatPaymentStatus) {
    /** 未支付 */
    WechatPaymentStatus["NOT_PAY"] = "NOTPAY";
    /** 已支付 */
    WechatPaymentStatus["SUCCESS"] = "SUCCESS";
    /** 已关闭 */
    WechatPaymentStatus["CLOSED"] = "CLOSED";
    /** 支付中 */
    WechatPaymentStatus["USERPAYING"] = "USERPAYING";
    /** 支付失败 */
    WechatPaymentStatus["PAY_ERROR"] = "PAYERROR";
})(WechatPaymentStatus || (exports.WechatPaymentStatus = WechatPaymentStatus = {}));
/**
 * 微信发货状态枚举
 */
var WechatShippingStatus;
(function (WechatShippingStatus) {
    /** 未发货 */
    WechatShippingStatus["NOT_SHIPPED"] = "NOT_SHIPPED";
    /** 已发货 */
    WechatShippingStatus["SHIPPED"] = "SHIPPED";
    /** 确认收货 */
    WechatShippingStatus["CONFIRMED"] = "CONFIRMED";
})(WechatShippingStatus || (exports.WechatShippingStatus = WechatShippingStatus = {}));
/**
 * 支付方式枚举
 */
var PaymentMethod;
(function (PaymentMethod) {
    /** 微信支付 */
    PaymentMethod["WECHAT_PAY"] = "wechat_pay";
    /** 积分抵扣 */
    PaymentMethod["POINT_PAY"] = "point_pay";
    /** 组合支付 */
    PaymentMethod["COMBINED"] = "combined";
})(PaymentMethod || (exports.PaymentMethod = PaymentMethod = {}));
