/**
 * ============================================================================
 * 模块名: M3 - 退款服务
 * 作者: Campus Mall Team
 * 创建日期: 2025-01-15
 * 描述: 处理退款申请、执行退款、查询退款状态、处理退款回调
 * ============================================================================
 */

import {
    Injectable,
    ID,
    Logger,
    TransactionalConnection,
    OrderService,
    Payment,
    Order,
    OrderState,
    RefundState,
    RequestContext,
    UserInputError,
    InternalServerError,
} from '@vendure/core';
import { Repository } from 'typeorm';
import axios from 'axios';
import * as crypto from 'crypto';

/**
 * 退款结果接口
 */
export interface RefundResult {
    success: boolean;
    refundId: ID;
    outRefundNo: string;   // 商户退款单号
    amount: number;          // 退款金额（分）
    status: RefundStatus;    // 退款状态
    message?: string;        // 结果信息
}

/**
 * 退款状态枚举
 */
export enum RefundStatus {
    PENDING = 'PENDING',       // 待处理
    PROCESSING = 'PROCESSING', // 处理中
    SUCCESS = 'SUCCESS',       // 退款成功
    FAILED = 'FAILED',         // 退款失败
    REJECTED = 'REJECTED',     // 已拒绝
    CLOSED = 'CLOSED',         // 已关闭
}

/**
 * 退款申请参数接口
 */
export interface ApplyRefundInput {
    orderId: ID;           // 订单ID
    reason: string;        // 退款原因
    amount?: number;       // 退款金额（分），不传则全额退款
}

/**
 * 退款记录实体
 */
export class RefundRecord {
    id!: ID;
    orderId!: ID;
    paymentId!: ID;
    outRefundNo!: string;   // 商户退款单号
    outTradeNo!: string;    // 商户订单号
    transactionId?: string; // 微信支付交易号
    amount!: number;        // 退款金额（分）
    totalAmount!: number;   // 订单总金额（分）
    reason!: string;        // 退款原因
    status!: RefundStatus;  // 退款状态
    refundChannel?: string; // 退款渠道
    userReceivedAccount?: string; // 用户收款账户
    wxResponse?: string;    // 微信返回的原始响应
    createdAt!: Date;
    updatedAt!: Date;
    completedAt?: Date;
}

/**
 * 微信支付退款请求参数
 */
interface WechatRefundRequest {
    out_refund_no: string;   // 商户退款单号
    out_trade_no: string;    // 商户订单号
    amount: {
        refund: number;      // 退款金额（分）
        total: number;       // 原订单金额（分）
        currency: string;    // 货币类型
    };
    reason: string;          // 退款原因
    notify_url: string;      // 退款结果回调URL
}

/**
 * 微信支付退款响应
 */
interface WechatRefundResponse {
    status: string;          // 退款状态
    refund_id: string;       // 微信退款单号
    out_refund_no: string;   // 商户退款单号
    transaction_id: string;  // 微信交易号
    out_trade_no: string;    // 商户订单号
    amount: {
        refund: number;
        total: number;
    };
    channel: string;
    user_received_account: string;
    create_time: string;
    success_time?: string;
}

/**
 * 退款服务
 * 负责处理退款的全生命周期，包括申请、执行、查询和回调
 */
@Injectable()
export class RefundService {
    private readonly loggerContext = 'RefundService';

    // 微信支付配置（实际应从配置服务获取）
    private readonly WECHAT_MCH_ID = process.env.WECHAT_MCH_ID || '';
    private readonly WECHAT_API_V3_KEY = process.env.WECHAT_API_V3_KEY || '';
    private readonly WECHAT_CERT_SERIAL_NO = process.env.WECHAT_CERT_SERIAL_NO || '';
    private readonly WECHAT_PRIVATE_KEY_PATH = process.env.WECHAT_PRIVATE_KEY_PATH || '';
    private readonly WECHAT_REFUND_NOTIFY_URL = `${process.env.API_BASE_URL || ''}/payments/wechat/refund-notify`;

    // 微信支付退款API
    private readonly WECHAT_REFUND_API = 'https://api.mch.weixin.qq.com/v3/refund/domestic/refunds';

    constructor(
        private connection: TransactionalConnection,
        private orderService: OrderService,
    ) {}

    /**
     * 申请退款
     * 创建退款记录并提交微信退款请求
     * @param orderId - 订单ID
     * @param reason - 退款原因
     * @param amount - 退款金额（分），不传则全额退款
     * @returns 退款结果
     */
    async applyRefund(
        ctx: RequestContext,
        orderId: ID,
        reason: string,
        amount?: number,
    ): Promise<RefundResult> {
        Logger.info(`申请退款 - 订单ID: ${orderId}, 金额: ${amount || '全额'}`, this.loggerContext);

        try {
            // 1. 查询订单信息
            const order = await this.orderService.findOne(ctx, orderId);
            if (!order) {
                throw new UserInputError('订单不存在');
            }

            // 2. 校验订单状态（已支付才能退款）
            if (
                order.state !== OrderState.PaymentAuthorized &&
                order.state !== OrderState.PaymentSettled &&
                order.state !== OrderState.Fulfilled &&
                order.state !== OrderState.Shipped &&
                order.state !== OrderState.Delivered
            ) {
                throw new UserInputError(
                    `订单状态不允许退款，当前状态: ${order.state}`,
                );
            }

            // 3. 获取支付信息
            const payment = this.findSuccessfulPayment(order);
            if (!payment) {
                throw new UserInputError('订单没有找到成功的支付记录');
            }

            // 4. 确定退款金额
            const refundAmount = amount || payment.amount;
            if (refundAmount <= 0 || refundAmount > payment.amount) {
                throw new UserInputError('退款金额无效');
            }

            // 5. 幂等性校验 - 检查是否已有相同金额的退款在进行中
            const existingRefund = await this.findExistingRefund(orderId, refundAmount);
            if (existingRefund) {
                Logger.warn(`退款已存在，返回已有结果 - 退款单号: ${existingRefund.outRefundNo}`, this.loggerContext);
                return {
                    success: existingRefund.status === RefundStatus.SUCCESS,
                    refundId: existingRefund.id,
                    outRefundNo: existingRefund.outRefundNo,
                    amount: existingRefund.amount,
                    status: existingRefund.status,
                    message: '退款记录已存在',
                };
            }

            // 6. 生成退款单号
            const outRefundNo = this.generateRefundNo();

            // 7. 创建退款记录
            const refundRecord = await this.createRefundRecord({
                orderId,
                paymentId: payment.id,
                outRefundNo,
                outTradeNo: order.code,
                transactionId: payment.transactionId || '',
                amount: refundAmount,
                totalAmount: payment.amount,
                reason,
                status: RefundStatus.PENDING,
            });

            // 8. 调用微信支付退款API
            const result = await this.executeWechatRefund({
                refundRecord,
                payment,
                order,
            });

            Logger.info(`退款申请完成 - 退款单号: ${outRefundNo}, 状态: ${result.status}`, this.loggerContext);

            return {
                success: result.status === RefundStatus.PROCESSING || result.status === RefundStatus.SUCCESS,
                refundId: refundRecord.id,
                outRefundNo,
                amount: refundAmount,
                status: result.status,
                message: result.message,
            };
        } catch (error) {
            Logger.error(`申请退款失败 - 订单ID: ${orderId}: ${(error as Error).message}`, this.loggerContext);
            if (error instanceof UserInputError) {
                throw error;
            }
            throw new InternalServerError(`退款申请失败: ${(error as Error).message}`);
        }
    }

    /**
     * 执行退款（调用微信支付退款API）
     * @param refundId - 退款记录ID
     */
    async executeRefund(ctx: RequestContext, refundId: ID): Promise<void> {
        Logger.info(`执行退款 - 退款ID: ${refundId}`, this.loggerContext);

        try {
            // 查询退款记录
            const refundRecord = await this.getRefundRecord(refundId);
            if (!refundRecord) {
                throw new UserInputError('退款记录不存在');
            }

            // 幂等性校验：已成功或已关闭的退款不再重复处理
            if (
                refundRecord.status === RefundStatus.SUCCESS ||
                refundRecord.status === RefundStatus.CLOSED
            ) {
                Logger.info(`退款已完成或已关闭，跳过执行 - 退款单号: ${refundRecord.outRefundNo}`, this.loggerContext);
                return;
            }

            // 查询关联订单
            const order = await this.orderService.findOne(ctx, refundRecord.orderId);
            if (!order) {
                throw new UserInputError('关联订单不存在');
            }

            // 获取支付信息
            const payment = this.findSuccessfulPayment(order);
            if (!payment) {
                throw new UserInputError('没有找到成功的支付记录');
            }

            // 调用微信支付退款API
            await this.executeWechatRefund({
                refundRecord,
                payment,
                order,
            });
        } catch (error) {
            Logger.error(`执行退款失败 - 退款ID: ${refundId}: ${(error as Error).message}`, this.loggerContext);
            throw error;
        }
    }

    /**
     * 查询退款状态
     * @param refundId - 退款记录ID
     * @returns 当前退款状态
     */
    async queryRefundStatus(refundId: ID): Promise<RefundStatus> {
        Logger.info(`查询退款状态 - 退款ID: ${refundId}`, this.loggerContext);

        try {
            const refundRecord = await this.getRefundRecord(refundId);
            if (!refundRecord) {
                throw new UserInputError('退款记录不存在');
            }

            // 如果退款还在处理中，查询微信最新状态
            if (refundRecord.status === RefundStatus.PROCESSING) {
                const wxStatus = await this.queryWechatRefundStatus(refundRecord.outRefundNo);
                
                // 更新本地状态
                if (wxStatus && wxStatus !== refundRecord.status) {
                    await this.updateRefundStatus(refundId, wxStatus);
                    return wxStatus;
                }
            }

            return refundRecord.status;
        } catch (error) {
            Logger.error(`查询退款状态失败 - 退款ID: ${refundId}: ${(error as Error).message}`, this.loggerContext);
            throw error;
        }
    }

    /**
     * 处理微信支付退款回调通知
     * 幂等性处理：同一退款单号多次回调只处理一次
     * @param notifyData - 微信回调数据
     */
    async handleRefundNotify(notifyData: any): Promise<{ code: string; message: string }> {
        Logger.info('处理微信退款回调通知', this.loggerContext);

        try {
            // 1. 解密回调数据
            const decryptedData = this.decryptNotifyData(notifyData);
            const { out_refund_no, refund_status, refund_id, amount: refundAmount } = decryptedData;

            // 2. 查询退款记录
            const refundRecord = await this.findRefundByOutRefundNo(out_refund_no);
            if (!refundRecord) {
                Logger.warn(`退款回调: 退款记录不存在 - ${out_refund_no}`, this.loggerContext);
                // 返回成功，避免微信重复通知
                return { code: 'SUCCESS', message: 'OK' };
            }

            // 3. 幂等性校验 - 已完成的退款不再处理
            if (refundRecord.status === RefundStatus.SUCCESS) {
                Logger.info(`退款回调: 退款已成功，忽略重复通知 - ${out_refund_no}`, this.loggerContext);
                return { code: 'SUCCESS', message: 'OK' };
            }

            // 4. 根据微信返回的状态更新退款记录
            let newStatus: RefundStatus;
            switch (refund_status) {
                case 'SUCCESS':
                    newStatus = RefundStatus.SUCCESS;
                    break;
                case 'CLOSED':
                    newStatus = RefundStatus.CLOSED;
                    break;
                case 'ABNORMAL':
                    newStatus = RefundStatus.FAILED;
                    break;
                default:
                    newStatus = RefundStatus.PROCESSING;
            }

            // 5. 更新退款记录状态
            await this.updateRefundStatus(refundRecord.id, newStatus, {
                transactionId: refund_id,
                wxResponse: JSON.stringify(decryptedData),
            });

            // 6. 如果退款成功，更新订单状态
            if (newStatus === RefundStatus.SUCCESS) {
                await this.handleRefundSuccess(refundRecord);
            }

            Logger.info(`退款回调处理完成 - 退款单号: ${out_refund_no}, 状态: ${newStatus}`, this.loggerContext);
            return { code: 'SUCCESS', message: 'OK' };
        } catch (error) {
            Logger.error(`退款回调处理失败: ${(error as Error).message}`, this.loggerContext);
            // 返回失败，让微信重试
            return { code: 'FAIL', message: (error as Error).message };
        }
    }

    // ==================== 私有方法 ====================

    /**
     * 查找成功的支付记录
     */
    private findSuccessfulPayment(order: Order): Payment | undefined {
        return order.payments?.find(
            (p) => p.state === 'Authorized' || p.state === 'Settled',
        );
    }

    /**
     * 查找已存在的退款记录（幂等性校验）
     */
    private async findExistingRefund(orderId: ID, amount: number): Promise<RefundRecord | undefined> {
        // TODO: 实际项目中应从数据库查询
        // const repo = this.connection.getRepository(ctx, RefundRecordEntity);
        // return repo.findOne({ where: { orderId, amount, status: Not(RefundStatus.CLOSED) } });
        return undefined;
    }

    /**
     * 根据退款单号查找退款记录
     */
    private async findRefundByOutRefundNo(outRefundNo: string): Promise<RefundRecord | undefined> {
        // TODO: 实际项目中应从数据库查询
        return undefined;
    }

    /**
     * 获取退款记录
     */
    private async getRefundRecord(refundId: ID): Promise<RefundRecord | undefined> {
        // TODO: 实际项目中应从数据库查询
        return undefined;
    }

    /**
     * 创建退款记录
     */
    private async createRefundRecord(data: Partial<RefundRecord>): Promise<RefundRecord> {
        // TODO: 实际项目中应保存到数据库
        return { ...data, id: Date.now().toString(), createdAt: new Date(), updatedAt: new Date() } as RefundRecord;
    }

    /**
     * 更新退款状态
     */
    private async updateRefundStatus(
        refundId: ID,
        status: RefundStatus,
        extra?: Partial<RefundRecord>,
    ): Promise<void> {
        // TODO: 实际项目中应更新数据库
        Logger.info(`更新退款状态 - ID: ${refundId}, 状态: ${status}`, this.loggerContext);
    }

    /**
     * 生成退款单号
     * 格式: RF + 年月日 + 6位随机数
     */
    private generateRefundNo(): string {
        const date = new Date();
        const dateStr = date.getFullYear().toString() +
            String(date.getMonth() + 1).padStart(2, '0') +
            String(date.getDate()).padStart(2, '0');
        const random = Math.floor(Math.random() * 900000 + 100000);
        return `RF${dateStr}${random}`;
    }

    /**
     * 执行微信支付退款请求
     */
    private async executeWechatRefund({
        refundRecord,
        payment,
        order,
    }: {
        refundRecord: RefundRecord;
        payment: Payment;
        order: Order;
    }): Promise<{ status: RefundStatus; message?: string }> {
        try {
            // 构建请求体
            const requestBody: WechatRefundRequest = {
                out_refund_no: refundRecord.outRefundNo,
                out_trade_no: order.code,
                amount: {
                    refund: refundRecord.amount,
                    total: refundRecord.totalAmount,
                    currency: 'CNY',
                },
                reason: refundRecord.reason,
                notify_url: this.WECHAT_REFUND_NOTIFY_URL,
            };

            Logger.info(`调用微信退款API - 退款单号: ${refundRecord.outRefundNo}`, this.loggerContext);

            // TODO: 实际项目中需要签名并发送请求
            // 签名流程：
            // 1. 序列化请求体
            // 2. 使用商户私钥生成签名
            // 3. 设置Authorization请求头
            // 4. 发送POST请求

            // const signature = this.generateSignature('POST', '/v3/refund/domestic/refunds', requestBody);
            // const response = await axios.post<WechatRefundResponse>(
            //   this.WECHAT_REFUND_API,
            //   requestBody,
            //   {
            //     headers: {
            //       'Authorization': `WECHATPAY2-SHA256-RSA2048 ${signature}`,
            //       'Content-Type': 'application/json',
            //     },
            //   },
            // );

            // 模拟成功响应（实际项目中应使用真实API调用）
            const mockResponse: WechatRefundResponse = {
                status: 'PROCESSING',
                refund_id: `REFUND_${Date.now()}`,
                out_refund_no: refundRecord.outRefundNo,
                transaction_id: payment.transactionId || '',
                out_trade_no: order.code,
                amount: {
                    refund: refundRecord.amount,
                    total: refundRecord.totalAmount,
                },
                channel: 'ORIGINAL',
                user_received_account: '支付用户零钱',
                create_time: new Date().toISOString(),
            };

            // 更新退款记录为处理中
            await this.updateRefundStatus(refundRecord.id, RefundStatus.PROCESSING, {
                transactionId: mockResponse.refund_id,
                wxResponse: JSON.stringify(mockResponse),
            });

            return {
                status: RefundStatus.PROCESSING,
                message: '退款已提交，等待微信支付处理',
            };
        } catch (error) {
            Logger.error(`微信退款API调用失败: ${(error as Error).message}`, this.loggerContext);

            // 更新退款状态为失败
            await this.updateRefundStatus(refundRecord.id, RefundStatus.FAILED);

            throw new InternalServerError(`退款请求失败: ${(error as Error).message}`);
        }
    }

    /**
     * 查询微信退款状态
     */
    private async queryWechatRefundStatus(outRefundNo: string): Promise<RefundStatus | undefined> {
        try {
            // TODO: 实际项目中应调用微信查询退款API
            // const response = await axios.get(
            //   `${this.WECHAT_REFUND_API}/out-refund-no/${outRefundNo}`,
            //   { headers: { Authorization: ... } },
            // );
            // return this.mapWechatStatus(response.data.status);
            return undefined;
        } catch (error) {
            Logger.error(`查询微信退款状态失败: ${(error as Error).message}`, this.loggerContext);
            return undefined;
        }
    }

    /**
     * 解密微信回调数据
     */
    private decryptNotifyData(notifyData: any): any {
        try {
            // TODO: 实际项目中应使用微信提供的解密方式
            // 1. 从notifyData中获取resource
            // 2. 使用APIv3密钥解密
            // 3. 返回解密后的数据
            return notifyData.resource || notifyData;
        } catch (error) {
            Logger.error(`解密回调数据失败: ${(error as Error).message}`, this.loggerContext);
            throw new InternalServerError('回调数据解密失败');
        }
    }

    /**
     * 退款成功后的处理
     * 更新订单状态等
     */
    private async handleRefundSuccess(refundRecord: RefundRecord): Promise<void> {
        Logger.info(`退款成功处理 - 订单ID: ${refundRecord.orderId}, 退款金额: ${refundRecord.amount}`, this.loggerContext);

        // TODO: 
        // 1. 更新订单退款状态
        // 2. 如果全额退款，将订单状态改为已退款
        // 3. 发送退款成功通知给用户
        // 4. 记录退款日志
    }

    /**
     * 生成微信支付API签名
     * 使用商户私钥进行RSA-SHA256签名
     */
    private generateSignature(method: string, urlPath: string, body?: any): string {
        const timestamp = Math.floor(Date.now() / 1000).toString();
        const nonceStr = crypto.randomBytes(16).toString('hex');
        const bodyStr = body ? JSON.stringify(body) : '';
        const message = `${method}\n${urlPath}\n${timestamp}\n${nonceStr}\n${bodyStr}\n`;

        // TODO: 从文件读取私钥进行签名
        // const privateKey = fs.readFileSync(this.WECHAT_PRIVATE_KEY_PATH);
        // const sign = crypto.createSign('RSA-SHA256');
        // sign.update(message);
        // const signature = sign.sign(privateKey, 'base64');

        // return `${this.WECHAT_MCH_ID}\n${timestamp}\n${nonceStr}\n${signature}\n`;
        return '';
    }
}
