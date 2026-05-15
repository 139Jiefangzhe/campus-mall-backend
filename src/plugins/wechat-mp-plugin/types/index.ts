/**
 * 模块：M7-微信小程序API
 * 文件：类型定义
 * 说明：定义微信小程序API模块所需的全部类型、接口和枚举
 */

import { Customer, Order, VendureEntity } from '@vendure/core';

// ==================== JWT相关 ====================

/**
 * JWT Payload 结构
 */
export interface JWTPayload {
  /** Customer ID */
  sub: string;
  /** 微信openid */
  openid: string;
  /** 签发时间 */
  iat: number;
  /** 过期时间 */
  exp: number;
  /** Token类型 */
  type: 'access' | 'refresh';
}

/**
 * 微信登录返回结果
 */
export interface WechatLoginResult {
  /** Access Token */
  token: string;
  /** 刷新Token */
  refreshToken: string;
  /** 过期时间(秒) */
  expiresIn: number;
  /** 客户信息 */
  customer: Customer | null;
}

// ==================== 微信相关 ====================

/**
 * 微信code2Session接口返回
 */
export interface WechatSession {
  /** 微信用户openid */
  openid: string;
  /** 微信用户unionid */
  unionid?: string;
  /** 会话密钥 */
  session_key: string;
  /** 错误码 */
  errcode?: number;
  /** 错误信息 */
  errmsg?: string;
}

/**
 * 微信小程序订阅消息数据项
 */
export interface SubscribeMessageDataItem {
  value: string;
}

/**
 * 微信小程序订阅消息发送参数
 */
export interface SubscribeMessageParams {
  /** 接收者openid */
  touser: string;
  /** 模板ID */
  template_id: string;
  /** 点击模板卡片后的跳转页面 */
  page?: string;
  /** 模板数据 */
  data: Record<string, SubscribeMessageDataItem>;
  /** 跳转小程序类型 */
  miniprogram_state?: 'developer' | 'trial' | 'formal';
  /** 语言类型 */
  lang?: string;
}

// ==================== 购物车相关 ====================

/**
 * 添加到购物车输入参数
 */
export interface AddToCartInput {
  /** 商品Variant ID */
  productVariantId: string;
  /** 数量 */
  quantity: number;
  /** 自定义字段 */
  customFields?: {
    /** 是否选中 */
    selected?: boolean;
  };
}

/**
 * 购物车商品项选择状态
 */
export interface CartItemSelection {
  /** 订单行ID */
  lineId: string;
  /** 是否选中 */
  selected: boolean;
}

// ==================== 订单相关 ====================

/**
 * 创建小程序订单输入参数
 */
export interface CreateShopOrderInput {
  /** 关联学生ID */
  studentId?: string;
  /** 配送类型: logistics-物流, pickup-自提, home_delivery-送货上门 */
  deliveryType: string;
  /** 自提点ID */
  pickupPointId?: string;
  /** 配送时间段 */
  deliveryTimeSlot?: string;
  /** 优惠券码 */
  couponCode?: string;
  /** 订单备注 */
  note?: string;
}

/**
 * 订单列表查询参数
 */
export interface OrderListOptions {
  /** 跳过条数 */
  skip?: number;
  /** 获取条数 */
  take?: number;
  /** 排序字段 */
  sort?: Record<string, 'ASC' | 'DESC'>;
  /** 筛选状态 */
  status?: string;
}

// ==================== 优惠券相关 ====================

/**
 * 优惠券类型
 */
export enum CouponType {
  /** 满减券 */
  FULL_REDUCTION = 'full_reduction',
  /** 折扣券 */
  DISCOUNT = 'discount',
}

/**
 * 优惠券适用范围
 */
export enum CouponScope {
  /** 全平台通用 */
  ALL = 'all',
  /** 指定品类 */
  CATEGORY = 'category',
  /** 指定商品 */
  PRODUCT = 'product',
}

/**
 * 用户优惠券状态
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
 * 优惠券状态筛选
 */
export enum CouponStatusFilter {
  UNUSED = 'UNUSED',
  USED = 'USED',
  EXPIRED = 'EXPIRED',
}

// ==================== 积分相关 ====================

/**
 * 积分变动类型
 */
export enum PointType {
  /** 获得积分 */
  EARN = 'earn',
  /** 消费积分 */
  CONSUME = 'consume',
  /** 退还积分 */
  REFUND = 'refund',
}

/**
 * 积分规则类型
 */
export enum PointRuleType {
  /** 订单积分 */
  ORDER = 'order',
  /** 签到积分 */
  SIGNIN = 'signin',
  /** 积分兑换 */
  EXCHANGE = 'exchange',
}

/**
 * 积分信息
 */
export interface PointInfo {
  /** 当前余额 */
  balance: number;
  /** 累计获得 */
  totalEarned: number;
  /** 累计消费 */
  totalConsumed: number;
}

/**
 * 通用列表查询参数
 */
export interface ListOptions {
  skip?: number;
  take?: number;
  sort?: Record<string, 'ASC' | 'DESC'>;
}

/**
 * 分页列表结果
 */
export interface PaginatedList<T> {
  items: T[];
  totalItems: number;
}
