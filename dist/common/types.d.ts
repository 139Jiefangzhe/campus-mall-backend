import { Request } from 'express';
export interface JWTPayload {
    sub: string;
    openid: string;
    iat: number;
    exp: number;
    type: 'access' | 'refresh';
    roles?: string[];
}
export interface JWTRefreshPayload {
    sub: string;
    type: 'refresh';
    version: number;
    iat: number;
    exp: number;
}
export interface WechatSession {
    openid: string;
    unionid?: string;
    session_key: string;
    errcode?: number;
    errmsg?: string;
}
export interface WechatLoginResult {
    token: string;
    refreshToken: string;
    expiresIn: number;
    customer: {
        id: string;
        emailAddress: string;
        firstName: string;
        lastName: string;
        phoneNumber?: string;
    } | null;
}
export interface WechatPayOrderParams {
    outTradeNo: string;
    totalFee: number;
    body: string;
    openid: string;
    notifyUrl: string;
    attach?: string;
    goodsTag?: string;
    timeExpire?: number;
}
export interface WechatPayNotify {
    appid: string;
    mchId: string;
    transactionId: string;
    outTradeNo: string;
    totalFee: number;
    timeEnd: string;
    resultCode: string;
    nonceStr: string;
    sign: string;
}
export interface WechatPayV3Notify {
    appid: string;
    mchid: string;
    transaction_id: string;
    out_trade_no: string;
    trade_state: string;
    success_time?: string;
    amount: {
        total: number;
        payer_total: number;
        currency: string;
        payer_currency: string;
    };
    payer: {
        openid: string;
    };
    attach?: string;
}
interface WechatShippingItem {
    tracking_no: string;
    express_company: string;
    shipping_time?: string;
    item_list: Array<{
        merchant_item_id: string;
    }>;
}
export interface WechatShippingParams {
    order: {
        out_trade_no: string;
    };
    logistics_type: 1 | 2 | 3 | 4;
    shipping_list: WechatShippingItem[];
    upload_time?: string;
    payer: {
        openid: string;
    };
}
export interface PaginationParams {
    skip?: number;
    take?: number;
    sort?: Record<string, 'ASC' | 'DESC'>;
    filter?: Record<string, unknown>;
}
export interface PaginatedResult<T> {
    items: T[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
    pageSize: number;
}
export interface ApiResponse<T = unknown> {
    code: number;
    message: string;
    data: T;
    timestamp: number;
}
export interface CustomRequestContext {
    customerId?: string;
    openid?: string;
    requestId: string;
    tokenVersion?: number;
}
export interface AuthenticatedRequest extends Request {
    jwtPayload?: JWTPayload;
    customContext?: CustomRequestContext;
}
export interface FileUploadResult {
    identifier: string;
    url: string;
    presignedUrl?: string;
    size: number;
    mimetype: string;
    originalName: string;
}
export interface OrderTimeoutJob {
    orderId: string;
    orderCode: string;
    createdAt: number;
    delay: number;
}
export interface HealthCheckResult {
    status: 'healthy' | 'unhealthy' | 'degraded';
    checks: {
        database?: {
            status: 'up' | 'down';
            responseTime: number;
        };
        redis?: {
            status: 'up' | 'down';
            responseTime: number;
        };
        minio?: {
            status: 'up' | 'down';
            responseTime: number;
        };
        app?: {
            status: 'up' | 'down';
            uptime: number;
            version: string;
        };
    };
    timestamp: number;
}
export {};
