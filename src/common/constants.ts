/**
 * ============================================================================
 * 模块名: 项目常量
 * 作者: Campus Mall Team
 * 创建日期: 2024-01-15
 * 描述: 校园商城全局常量定义，包括商品标签、分类配置、业务规则、
 *       时间配置、状态映射、微信/Redis配置等
 * ============================================================================
 */

import { DeliveryType, CouponType, CouponScope, CouponStatus, PointType } from './enums';

// ==================== API 相关常量 ====================

/** API 默认端口 */
export const DEFAULT_API_PORT = 3000;

/** Admin API 默认端口 */
export const DEFAULT_ADMIN_API_PORT = 3001;

/** Shop API 默认端口 */
export const DEFAULT_SHOP_API_PORT = 3000;

/** 默认分页大小 */
export const DEFAULT_PAGE_SIZE = 20;

/** 最大分页大小 */
export const MAX_PAGE_SIZE = 100;

// ==================== 商品标签常量 ====================

/** 商品标签 - 包邮 */
export const TAG_FREE_SHIPPING = 'free_shipping';
/** 商品标签 - 热销 */
export const TAG_HOT = 'hot';
/** 商品标签 - 特价 */
export const TAG_SPECIAL = 'special';
/** 商品标签 - 新品 */
export const TAG_NEW = 'new';
/** 商品标签 - 好评 */
export const TAG_GOOD_REVIEW = 'good_review';
/** 商品标签 - 满减 */
export const TAG_DISCOUNT = 'discount';

/** 所有商品标签集合 */
export const ALL_PRODUCT_TAGS = [
  TAG_FREE_SHIPPING,
  TAG_HOT,
  TAG_SPECIAL,
  TAG_NEW,
  TAG_GOOD_REVIEW,
  TAG_DISCOUNT,
] as const;

/** 商品标签中文映射 */
export const PRODUCT_TAG_LABELS: Record<string, string> = {
  [TAG_FREE_SHIPPING]: '包邮',
  [TAG_HOT]: '热销',
  [TAG_SPECIAL]: '特价',
  [TAG_NEW]: '新品',
  [TAG_GOOD_REVIEW]: '好评',
  [TAG_DISCOUNT]: '满减',
};

// ==================== 配送方式常量 ====================

/** 配送方式 - 物流快递 */
export const DELIVERY_LOGISTICS = 'logistics';
/** 配送方式 - 到校自提 */
export const DELIVERY_PICKUP = 'pickup';
/** 配送方式 - 送货上门 */
export const DELIVERY_HOME = 'home_delivery';

/** 所有配送方式集合 */
export const ALL_DELIVERY_TYPES = [
  DELIVERY_LOGISTICS,
  DELIVERY_PICKUP,
  DELIVERY_HOME,
] as const;

/** 配送方式中文映射 */
export const DELIVERY_TYPE_LABELS: Record<string, string> = {
  [DELIVERY_LOGISTICS]: '物流快递',
  [DELIVERY_PICKUP]: '到校自提',
  [DELIVERY_HOME]: '送货上门',
};

// ==================== 分类配置常量 ====================

/** 分类层级配置：6大主分类 + 子分类 */
export const CATEGORY_CONFIG = [
  {
    name: '学习文具',
    slug: 'stationery',
    children: [
      { name: '书写工具', slug: 'writing' },
      { name: '笔记本', slug: 'notebook' },
      { name: '文件夹', slug: 'folder' },
      { name: '美术用品', slug: 'art' },
    ],
  },
  {
    name: '生活用品',
    slug: 'daily',
    children: [
      { name: '纸品清洁', slug: 'paper' },
      { name: '收纳整理', slug: 'storage' },
    ],
  },
  {
    name: '食品饮料',
    slug: 'food',
    children: [
      { name: '零食', slug: 'snacks' },
      { name: '饮料', slug: 'drinks' },
    ],
  },
  {
    name: '数码配件',
    slug: 'digital',
    children: [
      { name: '数据线', slug: 'cable' },
      { name: '充电器', slug: 'charger' },
    ],
  },
  {
    name: '运动户外',
    slug: 'sports',
    children: [
      { name: '运动装备', slug: 'equipment' },
      { name: '户外用品', slug: 'outdoor' },
    ],
  },
  {
    name: '图书教材',
    slug: 'books',
    children: [
      { name: '教辅资料', slug: 'supplementary' },
      { name: '课外读物', slug: 'reading' },
    ],
  },
] as const;

// ==================== 种子数据配置 ====================

/** 种子商品数据配置 */
export const SEED_PRODUCTS = [
  {
    name: '晨光中性笔 0.5mm 黑色 12支装',
    slug: '晨光中性笔-0.5mm-黑色-12支装',
    description: '晨光经典中性笔，书写流畅，0.5mm标准笔尖，黑色墨水，适合日常书写和考试使用。',
    categorySlug: 'writing',
    price: 1290,
    originalPrice: 1890,
    sku: 'ST-001-001',
    tags: [TAG_HOT, TAG_FREE_SHIPPING],
    deliveryTypes: [DELIVERY_LOGISTICS, DELIVERY_PICKUP],
    isNew: false,
    weeklySales: 328,
  },
  {
    name: '五年中考三年模拟 数学 八年级',
    slug: '五年中考三年模拟-数学-八年级',
    description: '经典教辅资料，涵盖五年中考真题和三年模拟试题，助力八年级数学学习提升。',
    categorySlug: 'supplementary',
    price: 3590,
    originalPrice: 4590,
    sku: 'BK-001-001',
    tags: [TAG_GOOD_REVIEW],
    deliveryTypes: [DELIVERY_LOGISTICS, DELIVERY_PICKUP, DELIVERY_HOME],
    isNew: false,
    weeklySales: 156,
  },
  {
    name: '得力A4笔记本 加厚80页 5本装',
    slug: '得力A4笔记本-加厚80页-5本装',
    description: '得力高品质A4笔记本，加厚80页，纸张厚实不渗墨，5本装超值优惠。',
    categorySlug: 'notebook',
    price: 1990,
    originalPrice: 2990,
    sku: 'ST-002-001',
    tags: [TAG_DISCOUNT],
    deliveryTypes: [DELIVERY_LOGISTICS, DELIVERY_PICKUP],
    isNew: false,
    weeklySales: 215,
  },
  {
    name: '24色马克笔套装 双头设计',
    slug: '24色马克笔套装-双头设计',
    description: '24色双头马克笔套装，粗细双头设计，色彩鲜艳，适合手绘、设计、涂鸦等多种场景。',
    categorySlug: 'art',
    price: 4590,
    originalPrice: 5990,
    sku: 'ST-004-001',
    tags: [TAG_NEW],
    deliveryTypes: [DELIVERY_LOGISTICS, DELIVERY_HOME],
    isNew: true,
    weeklySales: 89,
  },
  {
    name: '维达抽纸 3层120抽 18包整箱',
    slug: '维达抽纸-3层120抽-18包整箱',
    description: '维达经典抽纸，3层加厚，120抽/包，整箱18包，柔软亲肤，吸水性强。',
    categorySlug: 'paper',
    price: 4590,
    originalPrice: 5990,
    sku: 'DL-001-001',
    tags: [TAG_FREE_SHIPPING],
    deliveryTypes: [DELIVERY_LOGISTICS, DELIVERY_PICKUP],
    isNew: false,
    weeklySales: 512,
  },
  {
    name: '奥利奥夹心饼干 523g家庭装',
    slug: '奥利奥夹心饼干-523g家庭装',
    description: '奥利奥经典夹心饼干，523g大包装，适合宿舍分享，美味不可抵挡。',
    categorySlug: 'snacks',
    price: 1990,
    originalPrice: 2990,
    sku: 'FD-001-001',
    tags: [TAG_SPECIAL, TAG_HOT],
    deliveryTypes: [DELIVERY_LOGISTICS, DELIVERY_PICKUP, DELIVERY_HOME],
    isNew: false,
    weeklySales: 423,
  },
  {
    name: '李宁运动毛巾 吸汗速干',
    slug: '李宁运动毛巾-吸汗速干',
    description: '李宁专业运动毛巾，吸汗速干面料，轻便易携带，运动健身必备。',
    categorySlug: 'equipment',
    price: 2590,
    originalPrice: 3990,
    sku: 'SP-001-001',
    tags: [TAG_NEW],
    deliveryTypes: [DELIVERY_LOGISTICS, DELIVERY_PICKUP],
    isNew: true,
    weeklySales: 67,
  },
  {
    name: 'Type-C快充数据线 1.5m',
    slug: 'type-c快充数据线-1.5m',
    description: 'Type-C接口快充数据线，1.5米加长设计，支持多种快充协议，尼龙编织耐用。',
    categorySlug: 'cable',
    price: 990,
    originalPrice: 1990,
    sku: 'DG-001-001',
    tags: [TAG_FREE_SHIPPING, TAG_SPECIAL],
    deliveryTypes: [DELIVERY_LOGISTICS, DELIVERY_PICKUP, DELIVERY_HOME],
    isNew: false,
    weeklySales: 287,
  },
] as const;

// ==================== 订单相关常量 ====================

/** 订单超时时间（分钟）- 15分钟未支付自动取消 */
export const ORDER_TIMEOUT_MINUTES = 15;

/** 订单超时检查Job队列名 */
export const ORDER_TIMEOUT_JOB_QUEUE = 'order-timeout';

/** 订单号前缀 */
export const ORDER_CODE_PREFIX = 'CM';

/** 自提码有效期（小时） */
export const PICKUP_CODE_VALID_HOURS = 72;

/** 送货上门时间段选项 */
export const DELIVERY_TIME_SLOTS = [
  '08:00-10:00',
  '10:00-12:00',
  '12:00-14:00',
  '14:00-16:00',
  '16:00-18:00',
  '18:00-20:00',
];

// ==================== 商品列表常量 ====================

/** 热销榜默认数量 */
export const DEFAULT_HOT_PRODUCT_LIMIT = 10;

/** 新品推荐默认数量 */
export const DEFAULT_NEW_PRODUCT_LIMIT = 10;

/** 新品标记时间范围（天）- 多少天内上架算新品 */
export const NEW_PRODUCT_DAYS = 7;

// ==================== 优惠券相关常量 ====================

/** 优惠券码长度 */
export const COUPON_CODE_LENGTH = 10;

/** 默认每人限领数量 */
export const DEFAULT_COUPON_PER_USER_LIMIT = 1;

/** 优惠券码字符集 */
export const COUPON_CODE_CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// ==================== 积分相关常量 ====================

/** 积分与金额兑换比例（1元 = X积分） */
export const POINT_TO_YUAN_RATIO = 100;

/** 默认积分抵扣比例（订单金额的X%可用积分抵扣） */
export const DEFAULT_POINT_DEDUCTION_RATIO = 0.1;

/** 单笔订单最大积分抵扣比例 */
export const MAX_POINT_DEDUCTION_RATIO = 0.5;

// ==================== 自提码相关常量 ====================

/** 自提码长度 */
export const PICKUP_CODE_LENGTH = 6;

/** 自提码字符集（排除易混淆字符） */
export const PICKUP_CODE_CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// ==================== JWT 相关常量 ====================

/** JWT Token 默认有效期 */
export const JWT_DEFAULT_EXPIRES_IN = '7d';

/** JWT Refresh Token 默认有效期 */
export const JWT_REFRESH_EXPIRES_IN = '30d';

/** JWT Access Token 有效期（秒） */
export const JWT_ACCESS_TOKEN_EXPIRES_IN = 7200;

// ==================== 缓存相关常量 ====================

/** Redis Key 前缀 */
export const REDIS_KEY_PREFIX = {
  /** Session 前缀 */
  SESSION: 'sess:',
  /** 缓存前缀 */
  CACHE: 'cache:',
  /** 支付通知锁前缀 */
  PAYMENT_LOCK: 'payment:notify:',
  /** 自提码前缀 */
  PICKUP_CODE: 'pickup:code:',
  /** 微信access_token前缀 */
  WECHAT_TOKEN: 'wechat:token:',
  /** 限流前缀 */
  RATE_LIMIT: 'ratelimit:',
} as const;

/** 缓存默认过期时间（秒） */
export const CACHE_DEFAULT_TTL = 3600;

/** 会话缓存过期时间（秒） */
export const SESSION_CACHE_TTL = 86400;

// ==================== 微信相关常量 ====================

/** 微信支付接口基础URL */
export const WECHAT_PAY_BASE_URL = 'https://api.mch.weixin.qq.com';

/** 微信小程序登录接口 */
export const WECHAT_MP_AUTH_URL = 'https://api.weixin.qq.com/sns/jscode2session';

/** 微信小程序access_token接口 */
export const WECHAT_MP_TOKEN_URL = 'https://api.weixin.qq.com/cgi-bin/token';

/** 微信发货信息录入接口 */
export const WECHAT_SHIPPING_URL = '/v3/payscore/shipping';

// ==================== MinIO 相关常量 ====================

/** 默认存储桶名称 */
export const DEFAULT_MINIO_BUCKET = 'campus-mall';

/** 预签名URL默认过期时间（秒） */
export const PRESIGNED_URL_EXPIRY = 3600;

/** 允许上传的图片类型 */
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

/** 最大上传文件大小（10MB） */
export const MAX_UPLOAD_FILE_SIZE = 10 * 1024 * 1024;

// ==================== 健康检查常量 ====================

/** 健康检查端点路径 */
export const HEALTH_CHECK_PATH = '/health';

// ==================== 显示名称映射 ====================

/** 配送方式显示名称映射 */
export const DELIVERY_TYPE_DISPLAY_LABELS: Record<DeliveryType, string> = {
  [DeliveryType.LOGISTICS]: '物流快递',
  [DeliveryType.PICKUP]: '到校自提',
  [DeliveryType.HOME_DELIVERY]: '送货上门',
};

/** 优惠券类型显示名称映射 */
export const COUPON_TYPE_LABELS: Record<CouponType, string> = {
  [CouponType.FULL_REDUCTION]: '满减券',
  [CouponType.DISCOUNT]: '折扣券',
};

/** 优惠券状态显示名称映射 */
export const COUPON_STATUS_LABELS: Record<CouponStatus, string> = {
  [CouponStatus.UNUSED]: '未使用',
  [CouponStatus.USED]: '已使用',
  [CouponStatus.EXPIRED]: '已过期',
};

/** 积分类型显示名称映射 */
export const POINT_TYPE_LABELS: Record<PointType, string> = {
  [PointType.EARN]: '获得',
  [PointType.CONSUME]: '消费',
  [PointType.REFUND]: '退还',
};
