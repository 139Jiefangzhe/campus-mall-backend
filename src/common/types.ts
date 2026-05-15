/**
 * ============================================================================
 * 模块名: 共享类型
 * 作者: Campus Mall Team
 * 创建日期: 2024-01-15
 * 描述: 校园商城全局TypeScript类型定义，包括JWT、微信、GraphQL等接口
 * ============================================================================
 */

import { Request } from 'express';

/**
 * JWT Token Payload 结构
 * 用于微信小程序登录后的身份认证
 */
export interface JWTPayload {
  /** 主题 - customer ID */
  sub: string;
  /** 微信用户openid */
  openid: string;
  /** 签发时间（Unix时间戳） */
  iat: number;
  /** 过期时间（Unix时间戳） */
  exp: number;
  /** Token类型：access-访问令牌, refresh-刷新令牌 */
  type: 'access' | 'refresh';
  /** 用户角色 */
  roles?: string[];
}

/**
 * JWT Refresh Token Payload 结构
 */
export interface JWTRefreshPayload {
  /** 主题 - customer ID */
  sub: string;
  /** Token类型 */
  type: 'refresh';
  /** Token版本号（用于Token吊销） */
  version: number;
  /** 签发时间 */
  iat: number;
  /** 过期时间 */
  exp: number;
}

/**
 * 微信小程序登录Session
 * 调用微信code2Session接口返回的数据
 */
export interface WechatSession {
  /** 用户唯一标识 */
  openid: string;
  /** 用户在开放平台的唯一标识符 */
  unionid?: string;
  /** 会话密钥 */
  session_key: string;
  /** 错误码 */
  errcode?: number;
  /** 错误信息 */
  errmsg?: string;
}

/**
 * 微信小程序登录结果
 * 返回给前端的登录响应
 */
export interface WechatLoginResult {
  /** 访问令牌 */
  token: string;
  /** 刷新令牌 */
  refreshToken: string;
  /** 过期时间（秒） */
  expiresIn: number;
  /** 用户信息 */
  customer: {
    id: string;
    emailAddress: string;
    firstName: string;
    lastName: string;
    phoneNumber?: string;
  } | null;
}

/**
 * 微信支付统一下单参数
 */
export interface WechatPayOrderParams {
  /** 商户订单号 */
  outTradeNo: string;
  /** 订单总金额（单位：分） */
  totalFee: number;
  /** 商品描述 */
  body: string;
  /** 用户openid */
  openid: string;
  /** 通知地址 */
  notifyUrl: string;
  /** 附加数据 */
  attach?: string;
  /** 订单优惠标记 */
  goodsTag?: string;
  /** 超时时间（分钟） */
  timeExpire?: number;
}

/**
 * 微信支付回调通知数据
 */
export interface WechatPayNotify {
  /** 应用ID */
  appid: string;
  /** 商户号 */
  mchId: string;
  /** 微信订单号 */
  transactionId: string;
  /** 商户订单号 */
  outTradeNo: string;
  /** 订单金额 */
  totalFee: number;
  /** 支付完成时间 */
  timeEnd: string;
  /** 交易状态 */
  resultCode: string;
  /** 随机字符串 */
  nonceStr: string;
  /** 签名 */
  sign: string;
}

/**
 * 微信支付V3通知解密后数据
 */
export interface WechatPayV3Notify {
  /** 应用ID */
  appid: string;
  /** 商户号 */
  mchid: string;
  /** 微信订单号 */
  transaction_id: string;
  /** 商户订单号 */
  out_trade_no: string;
  /** 交易状态 */
  trade_state: string;
  /** 支付完成时间 */
  success_time?: string;
  /** 订单金额 */
  amount: {
    total: number;
    payer_total: number;
    currency: string;
    payer_currency: string;
  };
  /** 支付者信息 */
  payer: {
    openid: string;
  };
  /** 附加数据 */
  attach?: string;
}

/**
 * 微信发货信息录入参数
 */
interface WechatShippingItem {
  /** 物流单号 */
  tracking_no: string;
  /** 物流公司编码 */
  express_company: string;
  /** 发货时间 */
  shipping_time?: string;
  /** 商品信息 */
  item_list: Array<{
    merchant_item_id: string;
  }>;
}

export interface WechatShippingParams {
  /** 订单 */
  order: {
    /** 商户订单号 */
    out_trade_no: string;
  };
  /** 物流信息 */
  logistics_type: 1 | 2 | 3 | 4; // 1-快递发货，2-同城配送，3-用户自提，4-无物流
  /** 发货模式 */
  shipping_list: WechatShippingItem[];
  /** 上传时间 */
  upload_time?: string;
  /** 支付者 */
  payer: {
    openid: string;
  };
}

/**
 * 分页请求参数
 */
export interface PaginationParams {
  /** 跳过数量 */
  skip?: number;
  /** 获取数量 */
  take?: number;
  /** 排序字段 */
  sort?: Record<string, 'ASC' | 'DESC'>;
  /** 过滤条件 */
  filter?: Record<string, unknown>;
}

/**
 * 分页响应结构
 */
export interface PaginatedResult<T> {
  /** 数据列表 */
  items: T[];
  /** 总数量 */
  totalItems: number;
  /** 当前页 */
  currentPage: number;
  /** 总页数 */
  totalPages: number;
  /** 每页大小 */
  pageSize: number;
}

/**
 * API 统一响应结构
 */
export interface ApiResponse<T = unknown> {
  /** 业务状态码 */
  code: number;
  /** 响应消息 */
  message: string;
  /** 响应数据 */
  data: T;
  /** 时间戳 */
  timestamp: number;
}

/**
 * GraphQL 上下文扩展
 */
export interface CustomRequestContext {
  /** 当前登录用户ID */
  customerId?: string;
  /** 当前用户openid */
  openid?: string;
  /** 请求ID（用于链路追踪） */
  requestId: string;
  /** Token版本号 */
  tokenVersion?: number;
}

/**
 * Express Request 扩展
 */
export interface AuthenticatedRequest extends Request {
  /** 解析后的JWT Payload */
  jwtPayload?: JWTPayload;
  /** 自定义上下文 */
  customContext?: CustomRequestContext;
}

/**
 * MinIO 文件上传结果
 */
export interface FileUploadResult {
  /** 文件唯一标识（bucket + key） */
  identifier: string;
  /** 文件URL */
  url: string;
  /** 预签名URL（用于私有bucket） */
  presignedUrl?: string;
  /** 文件大小（字节） */
  size: number;
  /** MIME类型 */
  mimetype: string;
  /** 原始文件名 */
  originalName: string;
}

/**
 * 订单超时Job数据
 */
export interface OrderTimeoutJob {
  /** 订单ID */
  orderId: string;
  /** 订单编码 */
  orderCode: string;
  /** Job创建时间 */
  createdAt: number;
  /** 延迟执行时间（毫秒） */
  delay: number;
}

/**
 * 健康检查结果
 */
export interface HealthCheckResult {
  /** 整体状态 */
  status: 'healthy' | 'unhealthy' | 'degraded';
  /** 各组件状态 */
  checks: {
    /** 数据库状态 */
    database?: { status: 'up' | 'down'; responseTime: number };
    /** Redis状态 */
    redis?: { status: 'up' | 'down'; responseTime: number };
    /** MinIO状态 */
    minio?: { status: 'up' | 'down'; responseTime: number };
    /** 应用状态 */
    app?: { status: 'up' | 'down'; uptime: number; version: string };
  };
  /** 检查时间戳 */
  timestamp: number;
}
