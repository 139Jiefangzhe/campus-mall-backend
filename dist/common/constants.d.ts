import { DeliveryType, CouponType, CouponStatus, PointType } from './enums';
export declare const DEFAULT_API_PORT = 3000;
export declare const DEFAULT_ADMIN_API_PORT = 3001;
export declare const DEFAULT_SHOP_API_PORT = 3000;
export declare const DEFAULT_PAGE_SIZE = 20;
export declare const MAX_PAGE_SIZE = 100;
export declare const TAG_FREE_SHIPPING = "free_shipping";
export declare const TAG_HOT = "hot";
export declare const TAG_SPECIAL = "special";
export declare const TAG_NEW = "new";
export declare const TAG_GOOD_REVIEW = "good_review";
export declare const TAG_DISCOUNT = "discount";
export declare const ALL_PRODUCT_TAGS: readonly ["free_shipping", "hot", "special", "new", "good_review", "discount"];
export declare const PRODUCT_TAG_LABELS: Record<string, string>;
export declare const DELIVERY_LOGISTICS = "logistics";
export declare const DELIVERY_PICKUP = "pickup";
export declare const DELIVERY_HOME = "home_delivery";
export declare const ALL_DELIVERY_TYPES: readonly ["logistics", "pickup", "home_delivery"];
export declare const DELIVERY_TYPE_LABELS: Record<string, string>;
export declare const CATEGORY_CONFIG: readonly [{
    readonly name: "学习文具";
    readonly slug: "stationery";
    readonly children: readonly [{
        readonly name: "书写工具";
        readonly slug: "writing";
    }, {
        readonly name: "笔记本";
        readonly slug: "notebook";
    }, {
        readonly name: "文件夹";
        readonly slug: "folder";
    }, {
        readonly name: "美术用品";
        readonly slug: "art";
    }];
}, {
    readonly name: "生活用品";
    readonly slug: "daily";
    readonly children: readonly [{
        readonly name: "纸品清洁";
        readonly slug: "paper";
    }, {
        readonly name: "收纳整理";
        readonly slug: "storage";
    }];
}, {
    readonly name: "食品饮料";
    readonly slug: "food";
    readonly children: readonly [{
        readonly name: "零食";
        readonly slug: "snacks";
    }, {
        readonly name: "饮料";
        readonly slug: "drinks";
    }];
}, {
    readonly name: "数码配件";
    readonly slug: "digital";
    readonly children: readonly [{
        readonly name: "数据线";
        readonly slug: "cable";
    }, {
        readonly name: "充电器";
        readonly slug: "charger";
    }];
}, {
    readonly name: "运动户外";
    readonly slug: "sports";
    readonly children: readonly [{
        readonly name: "运动装备";
        readonly slug: "equipment";
    }, {
        readonly name: "户外用品";
        readonly slug: "outdoor";
    }];
}, {
    readonly name: "图书教材";
    readonly slug: "books";
    readonly children: readonly [{
        readonly name: "教辅资料";
        readonly slug: "supplementary";
    }, {
        readonly name: "课外读物";
        readonly slug: "reading";
    }];
}];
export declare const SEED_PRODUCTS: readonly [{
    readonly name: "晨光中性笔 0.5mm 黑色 12支装";
    readonly slug: "晨光中性笔-0.5mm-黑色-12支装";
    readonly description: "晨光经典中性笔，书写流畅，0.5mm标准笔尖，黑色墨水，适合日常书写和考试使用。";
    readonly categorySlug: "writing";
    readonly price: 1290;
    readonly originalPrice: 1890;
    readonly sku: "ST-001-001";
    readonly tags: readonly ["hot", "free_shipping"];
    readonly deliveryTypes: readonly ["logistics", "pickup"];
    readonly isNew: false;
    readonly weeklySales: 328;
}, {
    readonly name: "五年中考三年模拟 数学 八年级";
    readonly slug: "五年中考三年模拟-数学-八年级";
    readonly description: "经典教辅资料，涵盖五年中考真题和三年模拟试题，助力八年级数学学习提升。";
    readonly categorySlug: "supplementary";
    readonly price: 3590;
    readonly originalPrice: 4590;
    readonly sku: "BK-001-001";
    readonly tags: readonly ["good_review"];
    readonly deliveryTypes: readonly ["logistics", "pickup", "home_delivery"];
    readonly isNew: false;
    readonly weeklySales: 156;
}, {
    readonly name: "得力A4笔记本 加厚80页 5本装";
    readonly slug: "得力A4笔记本-加厚80页-5本装";
    readonly description: "得力高品质A4笔记本，加厚80页，纸张厚实不渗墨，5本装超值优惠。";
    readonly categorySlug: "notebook";
    readonly price: 1990;
    readonly originalPrice: 2990;
    readonly sku: "ST-002-001";
    readonly tags: readonly ["discount"];
    readonly deliveryTypes: readonly ["logistics", "pickup"];
    readonly isNew: false;
    readonly weeklySales: 215;
}, {
    readonly name: "24色马克笔套装 双头设计";
    readonly slug: "24色马克笔套装-双头设计";
    readonly description: "24色双头马克笔套装，粗细双头设计，色彩鲜艳，适合手绘、设计、涂鸦等多种场景。";
    readonly categorySlug: "art";
    readonly price: 4590;
    readonly originalPrice: 5990;
    readonly sku: "ST-004-001";
    readonly tags: readonly ["new"];
    readonly deliveryTypes: readonly ["logistics", "home_delivery"];
    readonly isNew: true;
    readonly weeklySales: 89;
}, {
    readonly name: "维达抽纸 3层120抽 18包整箱";
    readonly slug: "维达抽纸-3层120抽-18包整箱";
    readonly description: "维达经典抽纸，3层加厚，120抽/包，整箱18包，柔软亲肤，吸水性强。";
    readonly categorySlug: "paper";
    readonly price: 4590;
    readonly originalPrice: 5990;
    readonly sku: "DL-001-001";
    readonly tags: readonly ["free_shipping"];
    readonly deliveryTypes: readonly ["logistics", "pickup"];
    readonly isNew: false;
    readonly weeklySales: 512;
}, {
    readonly name: "奥利奥夹心饼干 523g家庭装";
    readonly slug: "奥利奥夹心饼干-523g家庭装";
    readonly description: "奥利奥经典夹心饼干，523g大包装，适合宿舍分享，美味不可抵挡。";
    readonly categorySlug: "snacks";
    readonly price: 1990;
    readonly originalPrice: 2990;
    readonly sku: "FD-001-001";
    readonly tags: readonly ["special", "hot"];
    readonly deliveryTypes: readonly ["logistics", "pickup", "home_delivery"];
    readonly isNew: false;
    readonly weeklySales: 423;
}, {
    readonly name: "李宁运动毛巾 吸汗速干";
    readonly slug: "李宁运动毛巾-吸汗速干";
    readonly description: "李宁专业运动毛巾，吸汗速干面料，轻便易携带，运动健身必备。";
    readonly categorySlug: "equipment";
    readonly price: 2590;
    readonly originalPrice: 3990;
    readonly sku: "SP-001-001";
    readonly tags: readonly ["new"];
    readonly deliveryTypes: readonly ["logistics", "pickup"];
    readonly isNew: true;
    readonly weeklySales: 67;
}, {
    readonly name: "Type-C快充数据线 1.5m";
    readonly slug: "type-c快充数据线-1.5m";
    readonly description: "Type-C接口快充数据线，1.5米加长设计，支持多种快充协议，尼龙编织耐用。";
    readonly categorySlug: "cable";
    readonly price: 990;
    readonly originalPrice: 1990;
    readonly sku: "DG-001-001";
    readonly tags: readonly ["free_shipping", "special"];
    readonly deliveryTypes: readonly ["logistics", "pickup", "home_delivery"];
    readonly isNew: false;
    readonly weeklySales: 287;
}];
export declare const ORDER_TIMEOUT_MINUTES = 15;
export declare const ORDER_TIMEOUT_JOB_QUEUE = "order-timeout";
export declare const ORDER_CODE_PREFIX = "CM";
export declare const PICKUP_CODE_VALID_HOURS = 72;
export declare const DELIVERY_TIME_SLOTS: string[];
export declare const DEFAULT_HOT_PRODUCT_LIMIT = 10;
export declare const DEFAULT_NEW_PRODUCT_LIMIT = 10;
export declare const NEW_PRODUCT_DAYS = 7;
export declare const COUPON_CODE_LENGTH = 10;
export declare const DEFAULT_COUPON_PER_USER_LIMIT = 1;
export declare const COUPON_CODE_CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export declare const POINT_TO_YUAN_RATIO = 100;
export declare const DEFAULT_POINT_DEDUCTION_RATIO = 0.1;
export declare const MAX_POINT_DEDUCTION_RATIO = 0.5;
export declare const PICKUP_CODE_LENGTH = 6;
export declare const PICKUP_CODE_CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export declare const JWT_DEFAULT_EXPIRES_IN = "7d";
export declare const JWT_REFRESH_EXPIRES_IN = "30d";
export declare const JWT_ACCESS_TOKEN_EXPIRES_IN = 7200;
export declare const REDIS_KEY_PREFIX: {
    readonly SESSION: "sess:";
    readonly CACHE: "cache:";
    readonly PAYMENT_LOCK: "payment:notify:";
    readonly PICKUP_CODE: "pickup:code:";
    readonly WECHAT_TOKEN: "wechat:token:";
    readonly RATE_LIMIT: "ratelimit:";
};
export declare const CACHE_DEFAULT_TTL = 3600;
export declare const SESSION_CACHE_TTL = 86400;
export declare const WECHAT_PAY_BASE_URL = "https://api.mch.weixin.qq.com";
export declare const WECHAT_MP_AUTH_URL = "https://api.weixin.qq.com/sns/jscode2session";
export declare const WECHAT_MP_TOKEN_URL = "https://api.weixin.qq.com/cgi-bin/token";
export declare const WECHAT_SHIPPING_URL = "/v3/payscore/shipping";
export declare const DEFAULT_MINIO_BUCKET = "campus-mall";
export declare const PRESIGNED_URL_EXPIRY = 3600;
export declare const ALLOWED_IMAGE_TYPES: string[];
export declare const MAX_UPLOAD_FILE_SIZE: number;
export declare const HEALTH_CHECK_PATH = "/health";
export declare const DELIVERY_TYPE_DISPLAY_LABELS: Record<DeliveryType, string>;
export declare const COUPON_TYPE_LABELS: Record<CouponType, string>;
export declare const COUPON_STATUS_LABELS: Record<CouponStatus, string>;
export declare const POINT_TYPE_LABELS: Record<PointType, string>;
