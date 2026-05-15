/**
 * 模块：M6-支付集成
 * 文件：微信支付V3 SDK封装服务
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 *
 * 功能说明：
 * 封装微信支付V3 API调用，包括统一下单(JSAPI)、订单查询、申请退款、退款查询、回调验签等功能。
 * 使用RSA-SHA256签名算法，AES-256-GCM解密回调数据。
 */

import { Injectable } from '@nestjs/common';
import { Logger } from '@vendure/core';
import * as crypto from 'crypto';
import * as fs from 'fs';
import axios, { AxiosRequestConfig } from 'axios';

/**
 * 统一下单请求参数
 */
export interface UnifiedOrderParams {
  /** 商户订单号 */
  outTradeNo: string;
  /** 订单描述 */
  description: string;
  /** 订单金额（单位：分） */
  amount: number;
  /** 用户openid */
  openid: string;
  /** 通知地址 */
  notifyUrl: string;
  /** 附加数据（回调时原样返回） */
  attach?: string;
  /** 订单优惠标记 */
  goodsTag?: string;
  /** 订单失效时间 */
  timeExpire?: string;
}

/**
 * 统一下单返回结果
 */
export interface UnifiedOrderResult {
  /** 预支付交易会话标识 */
  prepayId: string;
}

/**
 * 订单查询结果
 */
export interface OrderQueryResult {
  /** 商户订单号 */
  outTradeNo: string;
  /** 微信支付订单号 */
  transactionId?: string;
  /** 交易状态 */
  tradeState: string;
  /** 交易类型 */
  tradeType?: string;
  /** 付款银行 */
  bankType?: string;
  /** 订单金额 */
  totalAmount: number;
  /** 用户支付金额 */
  payerTotal?: number;
  /** 交易完成时间 */
  successTime?: string;
  /** 附加数据 */
  attach?: string;
}

/**
 * 退款请求参数
 */
export interface RefundParams {
  /** 微信支付订单号（与outTradeNo二选一） */
  transactionId?: string;
  /** 商户订单号（与transactionId二选一） */
  outTradeNo?: string;
  /** 商户退款单号 */
  outRefundNo: string;
  /** 订单总金额（单位：分） */
  totalAmount: number;
  /** 退款金额（单位：分） */
  refundAmount: number;
  /** 退款原因 */
  reason?: string;
  /** 退款结果通知url */
  notifyUrl?: string;
  /** 退款资金来源 */
  fundsAccount?: string;
}

/**
 * 退款结果
 */
export interface RefundResult {
  /** 退款ID */
  refundId: string;
  /** 商户退款单号 */
  outRefundNo: string;
  /** 微信支付订单号 */
  transactionId?: string;
  /** 商户订单号 */
  outTradeNo?: string;
  /** 退款渠道 */
  channel?: string;
  /** 退款状态 */
  status: string;
  /** 退款入账账户 */
  userReceivedAccount?: string;
  /** 退款成功时间 */
  successTime?: string;
  /** 退款金额 */
  refundAmount: number;
  /** 订单金额 */
  totalAmount: number;
}

/**
 * 退款查询结果
 */
export interface RefundQueryResult {
  /** 退款ID */
  refundId: string;
  /** 商户退款单号 */
  outRefundNo: string;
  /** 微信支付订单号 */
  transactionId?: string;
  /** 商户订单号 */
  outTradeNo?: string;
  /** 退款渠道 */
  channel?: string;
  /** 退款状态 */
  status: string;
  /** 退款入账账户 */
  userReceivedAccount?: string;
  /** 退款成功时间 */
  successTime?: string;
  /** 退款金额 */
  refundAmount: number;
  /** 订单金额 */
  totalAmount: number;
}

/**
 * 发货信息录入参数
 */
export interface ShippingInfoParams {
  /** 微信支付订单号 */
  transactionId: string;
  /** 商户订单号 */
  outTradeNo?: string;
  /** 物流形式：1-实体发货，2-虚拟发货 */
  logisticsType: number;
  /** 发货模式：1-统一发货，2-分拆发货 */
  shippingMode: number;
  /** 物流信息列表 */
  logisticsList?: ShippingLogisticsItem[];
  /** 收货人信息 */
  receiver?: ShippingReceiver;
}

/**
 * 物流信息项
 */
export interface ShippingLogisticsItem {
  /** 物流单号 */
  trackingNo: string;
  /** 物流公司编码（使用微信支付定义的统一编码） */
  expressCompany: string;
  /** 商品信息 */
  goodsList: ShippingGoodsItem[];
  /** 发货时间 */
  shippingTime?: string;
}

/**
 * 发货商品项
 */
export interface ShippingGoodsItem {
  /** 商户侧商品编码 */
  merchantGoodsId: string;
  /** 微信支付商品编码 */
  wechatpayGoodsId?: string;
  /** 商品名称 */
  goodsName: string;
  /** 商品数量 */
  goodsNum: number;
  /** 商品单价（单位：分） */
  unitPrice?: number;
}

/**
 * 收货人信息
 */
export interface ShippingReceiver {
  /** 收货人姓名 */
  name: string;
  /** 收货地址 */
  address: string;
  /** 收货人手机号 */
  tel: string;
  /**
   * 收货地址地区编码
   * 使用国标GB/T 2260标准的省市区县6位数字代码
   */
  areaCode?: string;
}

/**
 * 发货信息录入结果
 */
export interface ShippingInfoResult {
  /** 业务结果码 */
  code: string;
  /** 业务结果描述 */
  message: string;
}

@Injectable()
export class WechatPaySdkService {
  private readonly loggerContext = 'WechatPaySdkService';
  private readonly apiBase = 'https://api.mch.weixin.qq.com';

  /** 商户号 */
  private mchId: string;
  /** 小程序appId */
  private appId: string;
  /** API V3密钥（用于解密回调数据） */
  private apiV3Key: string;
  /** 商户API证书序列号 */
  private certSerialNo: string;
  /** 商户私钥（PEM格式） */
  private privateKey: string;
  /** 微信支付公钥（用于验签，可选） */
  private publicKey?: string;
  /** 通知地址 */
  private notifyUrl: string;

  constructor() {
    // 从环境变量读取配置
    this.mchId = process.env.WECHAT_MCH_ID || '';
    this.appId = process.env.WECHAT_APPID || '';
    this.apiV3Key = process.env.WECHAT_API_V3_KEY || '';
    this.certSerialNo = process.env.WECHAT_CERT_SERIAL_NO || '';
    this.notifyUrl = process.env.WECHAT_NOTIFY_URL || '';

    // 从文件读取商户私钥
    const privateKeyPath = process.env.WECHAT_PRIVATE_KEY_PATH || '';
    if (privateKeyPath && fs.existsSync(privateKeyPath)) {
      this.privateKey = fs.readFileSync(privateKeyPath, 'utf8');
    } else {
      Logger.warn(`[微信支付SDK] 私钥文件不存在: ${privateKeyPath}`, this.loggerContext);
      this.privateKey = '';
    }

    // 可选：从文件读取微信支付公钥（用于验签）
    const publicKeyPath = process.env.WECHAT_PUBLIC_KEY_PATH || '';
    if (publicKeyPath && fs.existsSync(publicKeyPath)) {
      this.publicKey = fs.readFileSync(publicKeyPath, 'utf8');
    }

    Logger.info('[微信支付SDK] 服务已初始化', this.loggerContext);
  }

  /**
   * 统一下单（JSAPI）
   * 调用微信支付V3统一下单接口，获取prepay_id
   *
   * @param params - 统一下单参数
   * @returns 包含prepayId的结果
   */
  async unifiedOrder(params: UnifiedOrderParams): Promise<UnifiedOrderResult> {
    const url = `/v3/pay/transactions/jsapi`;
    const body = JSON.stringify({
      appid: this.appId,
      mchid: this.mchId,
      description: params.description,
      out_trade_no: params.outTradeNo,
      notify_url: params.notifyUrl || this.notifyUrl,
      amount: {
        total: params.amount,
        currency: 'CNY',
      },
      payer: {
        openid: params.openid,
      },
      attach: params.attach || '',
      goods_tag: params.goodsTag || undefined,
      time_expire: params.timeExpire || undefined,
    });

    Logger.info(`[统一下单] 商户订单号: ${params.outTradeNo}, 金额: ${params.amount}分`, this.loggerContext);

    try {
      const response = await this.request('POST', url, body);
      const result = response.data as { prepay_id: string };

      Logger.info(`[统一下单] 成功, prepay_id: ${result.prepay_id}`, this.loggerContext);

      return {
        prepayId: result.prepay_id,
      };
    } catch (error: any) {
      Logger.error(`[统一下单] 失败: ${params.outTradeNo} - ${error.response?.data || error.message}`, this.loggerContext);
      throw new Error(`统一下单失败: ${error.response?.data?.message || error.message}`);
    }
  }

  /**
   * 查询订单
   * 根据商户订单号查询微信支付订单状态
   *
   * @param outTradeNo - 商户订单号
   * @returns 订单查询结果
   */
  async queryOrder(outTradeNo: string): Promise<OrderQueryResult> {
    const url = `/v3/pay/transactions/out-trade-no/${outTradeNo}?mchid=${this.mchId}`;

    Logger.info(`[查询订单] 商户订单号: ${outTradeNo}`, this.loggerContext);

    try {
      const response = await this.request('GET', url, '');
      const data = response.data as any;

      return {
        outTradeNo: data.out_trade_no,
        transactionId: data.transaction_id,
        tradeState: data.trade_state,
        tradeType: data.trade_type,
        bankType: data.bank_type,
        totalAmount: data.amount?.total || 0,
        payerTotal: data.amount?.payer_total,
        successTime: data.success_time,
        attach: data.attach,
      };
    } catch (error: any) {
      Logger.error(`[查询订单] 失败: ${outTradeNo} - ${error.response?.data || error.message}`, this.loggerContext);
      throw new Error(`查询订单失败: ${error.response?.data?.message || error.message}`);
    }
  }

  /**
   * 申请退款
   * 调用微信支付V3退款接口
   *
   * @param params - 退款参数
   * @returns 退款结果
   */
  async refund(params: RefundParams): Promise<RefundResult> {
    const url = `/v3/refund/domestic/refunds`;
    const body = JSON.stringify({
      transaction_id: params.transactionId || undefined,
      out_trade_no: params.outTradeNo || undefined,
      out_refund_no: params.outRefundNo,
      amount: {
        refund: params.refundAmount,
        total: params.totalAmount,
        currency: 'CNY',
      },
      reason: params.reason || undefined,
      notify_url: params.notifyUrl || this.notifyUrl,
      funds_account: params.fundsAccount || undefined,
    });

    Logger.info(`[申请退款] 退款单号: ${params.outRefundNo}, 金额: ${params.refundAmount}分`, this.loggerContext);

    try {
      const response = await this.request('POST', url, body);
      const data = response.data as any;

      Logger.info(`[申请退款] 成功, 退款ID: ${data.refund_id}`, this.loggerContext);

      return {
        refundId: data.refund_id,
        outRefundNo: data.out_refund_no,
        transactionId: data.transaction_id,
        outTradeNo: data.out_trade_no,
        channel: data.channel,
        status: data.status,
        userReceivedAccount: data.user_received_account,
        successTime: data.success_time,
        refundAmount: data.amount?.refund || 0,
        totalAmount: data.amount?.total || 0,
      };
    } catch (error: any) {
      Logger.error(`[申请退款] 失败: ${params.outRefundNo} - ${error.response?.data || error.message}`, this.loggerContext);
      throw new Error(`申请退款失败: ${error.response?.data?.message || error.message}`);
    }
  }

  /**
   * 查询退款
   * 根据商户退款单号查询退款状态
   *
   * @param outRefundNo - 商户退款单号
   * @returns 退款查询结果
   */
  async queryRefund(outRefundNo: string): Promise<RefundQueryResult> {
    const url = `/v3/refund/domestic/refunds/${outRefundNo}`;

    Logger.info(`[查询退款] 退款单号: ${outRefundNo}`, this.loggerContext);

    try {
      const response = await this.request('GET', url, '');
      const data = response.data as any;

      return {
        refundId: data.refund_id,
        outRefundNo: data.out_refund_no,
        transactionId: data.transaction_id,
        outTradeNo: data.out_trade_no,
        channel: data.channel,
        status: data.status,
        userReceivedAccount: data.user_received_account,
        successTime: data.success_time,
        refundAmount: data.amount?.refund || 0,
        totalAmount: data.amount?.total || 0,
      };
    } catch (error: any) {
      Logger.error(`[查询退款] 失败: ${outRefundNo} - ${error.response?.data || error.message}`, this.loggerContext);
      throw new Error(`查询退款失败: ${error.response?.data?.message || error.message}`);
    }
  }

  /**
   * 验证回调签名
   * 验证微信支付回调请求的签名是否合法
   *
   * @param headers - HTTP请求头，需包含Wechatpay-Signature等
   * @param body - 请求体原始字符串
   * @returns 签名是否有效
   */
  async verifySignature(headers: any, body: string): Promise<boolean> {
    // 从请求头中提取签名信息
    const signature = headers['wechatpay-signature'] || headers['Wechatpay-Signature'];
    const timestamp = headers['wechatpay-timestamp'] || headers['Wechatpay-Timestamp'];
    const nonce = headers['wechatpay-nonce'] || headers['Wechatpay-Nonce'];
    const serial = headers['wechatpay-serial'] || headers['Wechatpay-Serial'];

    if (!signature || !timestamp || !nonce || !serial) {
      Logger.error('[验签] 缺少必要的请求头参数', this.loggerContext);
      return false;
    }

    // 构造验签串
    const message = `${timestamp}\n${nonce}\n${body}\n`;

    try {
      // 使用微信支付公钥验签（推荐）
      if (this.publicKey) {
        const verify = crypto.createVerify('RSA-SHA256');
        verify.update(message);
        const isValid = verify.verify(this.publicKey, signature, 'base64');
        Logger.info(`[验签] 使用公钥验签结果: ${isValid}`, this.loggerContext);
        return isValid;
      }

      // 备选：使用商户证书中的公钥（需要额外下载平台证书）
      // 实际生产环境应从微信支付平台证书下载接口获取公钥
      Logger.warn('[验签] 未配置微信支付公钥，验签可能失败', this.loggerContext);
      return false;
    } catch (error: any) {
      Logger.error(`[验签] 验签过程发生异常: ${error.message}`, this.loggerContext);
      return false;
    }
  }

  /**
   * 解密回调数据（AES-256-GCM）
   * 解密微信支付回调中的加密资源数据
   *
   * @param resource - 回调中的resource对象，包含ciphertext、associated_data、nonce
   * @returns 解密后的JSON对象
   */
  async decryptNotifyData(resource: {
    ciphertext: string;
    associated_data: string;
    nonce: string;
  }): Promise<any> {
    const { ciphertext, associated_data, nonce } = resource;
    const key = Buffer.from(this.apiV3Key, 'utf8');

    try {
      // 使用AES-256-GCM算法解密
      // 注意：nonce和associated_data需要从base64解码
      const nonceBuffer = Buffer.from(nonce, 'base64');
      const aadBuffer = Buffer.from(associated_data, 'utf8');
      const cipherBuffer = Buffer.from(ciphertext, 'base64');

      // GCM模式最后16字节是认证标签(auth tag)
      const authTag = cipherBuffer.slice(-16);
      const encryptedData = cipherBuffer.slice(0, -16);

      const decipher = crypto.createDecipheriv('aes-256-gcm', key, nonceBuffer);
      decipher.setAuthTag(authTag);
      decipher.setAAD(aadBuffer);

      let decrypted = decipher.update(encryptedData, undefined, 'utf8');
      decrypted += decipher.final('utf8');

      const result = JSON.parse(decrypted);
      Logger.info('[解密] 回调数据解密成功', this.loggerContext);
      return result;
    } catch (error: any) {
      Logger.error(`[解密] 解密回调数据失败: ${error.message}`, this.loggerContext);
      throw new Error(`解密回调数据失败: ${error.message}`);
    }
  }

  /**
   * 生成JSAPI调起支付参数
   * 为小程序前端生成调起支付所需的参数，包括签名
   *
   * @param prepayId - 统一下单获取的prepay_id
   * @returns JSAPI调起支付参数
   */
  generateJsapiParams(prepayId: string): {
    appId: string;
    timeStamp: string;
    nonceStr: string;
    package: string;
    signType: string;
    paySign: string;
  } {
    const timeStamp = Math.floor(Date.now() / 1000).toString();
    const nonceStr = this.generateNonceStr();
    const packageStr = `prepay_id=${prepayId}`;
    const signType = 'RSA';

    // 构造签名字符串
    const message = `${this.appId}\n${timeStamp}\n${nonceStr}\n${packageStr}\n`;

    // 使用商户私钥签名
    const sign = crypto.createSign('RSA-SHA256');
    sign.update(message);
    const paySign = sign.sign(this.privateKey, 'base64');

    Logger.info(`[JSAPI参数] 生成支付参数, prepay_id: ${prepayId}`, this.loggerContext);

    return {
      appId: this.appId,
      timeStamp,
      nonceStr,
      package: packageStr,
      signType,
      paySign,
    };
  }

  /**
   * 录入发货信息
   * 调用微信支付发货信息录入接口，用于交易结算管理
   *
   * @param params - 发货信息参数
   * @returns 录入结果
   */
  async uploadShippingInfo(params: ShippingInfoParams): Promise<ShippingInfoResult> {
    const url = `/v3/payscore/shipping`;
    const body = JSON.stringify({
      transaction_id: params.transactionId,
      out_trade_no: params.outTradeNo || undefined,
      logistics_type: params.logisticsType,
      shipping_mode: params.shippingMode,
      logistics_list: params.logisticsList?.map(item => ({
        tracking_no: item.trackingNo,
        express_company: item.expressCompany,
        goods_list: item.goodsList?.map(g => ({
          merchant_goods_id: g.merchantGoodsId,
          wechatpay_goods_id: g.wechatpayGoodsId || undefined,
          goods_name: g.goodsName,
          goods_num: g.goodsNum,
          unit_price: g.unitPrice || undefined,
        })),
        shipping_time: item.shippingTime || undefined,
      })),
      receiver: params.receiver
        ? {
            name: params.receiver.name,
            address: params.receiver.address,
            tel: params.receiver.tel,
            area_code: params.receiver.areaCode || undefined,
          }
        : undefined,
    });

    Logger.info(`[发货信息] 录入发货信息, 交易号: ${params.transactionId}`, this.loggerContext);

    try {
      const response = await this.request('POST', url, body);
      const data = response.data as any;

      Logger.info(`[发货信息] 录入成功, 交易号: ${params.transactionId}`, this.loggerContext);

      return {
        code: 'SUCCESS',
        message: '发货信息录入成功',
      };
    } catch (error: any) {
      // 发货信息录入失败不影响主流程，记录日志即可
      Logger.error(
        `[发货信息] 录入失败: ${params.transactionId} - ${error.response?.data || error.message}`,
        this.loggerContext,
      );
      return {
        code: 'FAIL',
        message: error.response?.data?.message || error.message || '发货信息录入失败',
      };
    }
  }

  /**
   * 查询发货信息
   * 查询已录入的发货信息
   *
   * @param transactionId - 微信支付订单号
   * @returns 发货信息
   */
  async queryShippingInfo(transactionId: string): Promise<any> {
    const url = `/v3/payscore/shipping/${transactionId}`;

    Logger.info(`[查询发货] 查询发货信息, 交易号: ${transactionId}`, this.loggerContext);

    try {
      const response = await this.request('GET', url, '');
      return response.data;
    } catch (error: any) {
      Logger.error(`[查询发货] 查询失败: ${transactionId} - ${error.response?.data || error.message}`, this.loggerContext);
      throw new Error(`查询发货信息失败: ${error.response?.data?.message || error.message}`);
    }
  }

  // ==================== 私有方法 ====================

  /**
   * 生成请求签名（RSA-SHA256）
   * 按照微信支付V3签名规范生成HTTP请求签名
   *
   * @param method - HTTP方法（GET/POST等）
   * @param urlPath - URL路径（不含域名）
   * @param body - 请求体（GET请求为空字符串）
   * @returns Authorization头值
   */
  private async generateSignature(method: string, urlPath: string, body: string): Promise<string> {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const nonceStr = this.generateNonceStr();

    // 构造签名串：HTTP方法\nURL路径\n时间戳\n随机字符串\n请求体\n
    const message = `${method}\n${urlPath}\n${timestamp}\n${nonceStr}\n${body}\n`;

    const sign = crypto.createSign('RSA-SHA256');
    sign.update(message);
    const signature = sign.sign(this.privateKey, 'base64');

    return `mchid="${this.mchId}",nonce_str="${nonceStr}",signature="${signature}",timestamp="${timestamp}",serial_no="${this.certSerialNo}"`;
  }

  /**
   * 发送HTTP请求
   * 封装微信支付V3 API请求，自动添加认证头
   *
   * @param method - HTTP方法
   * @param urlPath - URL路径
   * @param body - 请求体
   * @returns Axios响应
   */
  private async request(method: string, urlPath: string, body: string) {
    const signature = await this.generateSignature(method, urlPath, body);

    const config: AxiosRequestConfig = {
      method,
      url: `${this.apiBase}${urlPath}`,
      headers: {
        Authorization: `WECHATPAY2-SHA256-RSA2048 ${signature}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'User-Agent': 'VendureWechatPayPlugin/1.0',
      },
      timeout: 10000, // 10秒超时
    };

    if (body && method !== 'GET' && method !== 'DELETE') {
      config.data = body;
    }

    return axios(config);
  }

  /**
   * 生成随机字符串
   * 生成32位随机字符串用于接口请求
   *
   * @returns 随机字符串
   */
  private generateNonceStr(): string {
    return crypto.randomBytes(16).toString('hex');
  }
}
