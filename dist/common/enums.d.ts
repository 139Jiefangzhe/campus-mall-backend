export declare enum DeliveryType {
    LOGISTICS = "logistics",
    PICKUP = "pickup",
    HOME_DELIVERY = "home_delivery"
}
export declare enum ProductTag {
    FREE_SHIPPING = "free_shipping",
    HOT = "hot",
    SPECIAL = "special",
    NEW = "new",
    GOOD_REVIEW = "good_review",
    DISCOUNT = "discount"
}
export declare enum OrderDeliveryType {
    LOGISTICS = "logistics",
    PICKUP = "pickup",
    HOME_DELIVERY = "home_delivery"
}
export declare enum CouponType {
    FULL_REDUCTION = "full_reduction",
    DISCOUNT = "discount"
}
export declare enum CouponScope {
    ALL = "all",
    CATEGORY = "category",
    PRODUCT = "product"
}
export declare enum CouponStatus {
    UNUSED = "unused",
    USED = "used",
    EXPIRED = "expired"
}
export declare enum PointType {
    EARN = "earn",
    CONSUME = "consume",
    REFUND = "refund"
}
export declare enum PointRuleType {
    ORDER = "order",
    SIGNIN = "signin",
    EXCHANGE = "exchange"
}
export declare enum OrderStatus {
    ADDING_ITEMS = "AddingItems",
    ARRANGING_PAYMENT = "ArrangingPayment",
    PAYMENT_AUTHORIZED = "PaymentAuthorized",
    PAYMENT_SETTLED = "PaymentSettled",
    SHIPPED = "Shipped",
    DELIVERED = "Delivered",
    CANCELLED = "Cancelled",
    REFUNDING = "Refunding",
    REFUNDED = "Refunded"
}
export declare enum PickupOrderStatus {
    PENDING_PREPARATION = "pending_preparation",
    PREPARING = "preparing",
    WAITING_PICKUP = "waiting_pickup",
    PICKED_UP = "picked_up",
    EXPIRED = "expired"
}
export declare enum HomeDeliveryStatus {
    PENDING_ASSIGNMENT = "pending_assignment",
    WAITING_COLLECTION = "waiting_collection",
    DELIVERING = "delivering",
    DELIVERED = "delivered"
}
export declare enum ParentRelation {
    FATHER = "father",
    MOTHER = "mother",
    OTHER = "other"
}
export declare enum WechatPaymentStatus {
    NOT_PAY = "NOTPAY",
    SUCCESS = "SUCCESS",
    CLOSED = "CLOSED",
    USERPAYING = "USERPAYING",
    PAY_ERROR = "PAYERROR"
}
export declare enum WechatShippingStatus {
    NOT_SHIPPED = "NOT_SHIPPED",
    SHIPPED = "SHIPPED",
    CONFIRMED = "CONFIRMED"
}
export declare enum PaymentMethod {
    WECHAT_PAY = "wechat_pay",
    POINT_PAY = "point_pay",
    COMBINED = "combined"
}
