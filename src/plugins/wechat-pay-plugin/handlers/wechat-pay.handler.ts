/**
 * 模块：M6-支付集成
 * 文件：微信支付处理器
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 *
 * 功能说明：
 * 实现Vendure PaymentHandler接口，集成微信支付V3 JSAPI支付方式。
 * 包含创建支付（统一下单）和结算支付（查询订单状态）两个核心操作。
 */

import {
  PaymentMethodHandler,
  CreatePaymentResult,
  SettlePaymentResult,
  LanguageCode,
} from '@vendure/core';
import { WechatPaySdkService } from '../services/wechat-pay-sdk.service';

/**
 * 微信支付处理器
 * 实现Vendure PaymentHandler接口，对接微信支付V3 API
 *
 * 配置参数：
 * - appId: 小程序appId
 * - mchId: 商户号
 *
 * 注意：敏感配置（私钥、API密钥等）从环境变量读取，不在数据库中存储
 */
export const wechatPayPaymentHandler = new PaymentMethodHandler({
  /** 支付方式代码 */
  code: 'wechat-pay',

  /** 支付方式描述 */
  description: [
    { languageCode: LanguageCode.zh_Hans, value: '微信支付（JSAPI）' },
    { languageCode: LanguageCode.en, value: 'WeChat Pay (JSAPI)' },
  ],

  /**
   * 支付处理器参数定义
   * 这些参数在Admin后台配置PaymentMethod时设置
   */
  args: {
    /** 小程序AppID */
    appId: {
      type: 'string',
      required: true,
      label: [
        { languageCode: LanguageCode.zh_Hans, value: '小程序AppID' },
        { languageCode: LanguageCode.en, value: 'Mini Program AppID' },
      ],
    },
    /** 商户号 */
    mchId: {
      type: 'string',
      required: true,
      label: [
        { languageCode: LanguageCode.zh_Hans, value: '商户号' },
        { languageCode: LanguageCode.en, value: 'Merchant ID' },
      ],
    },
    /** 是否沙箱模式 */
    sandbox: {
      type: 'boolean',
      required: false,
      defaultValue: false,
      label: [
        { languageCode: LanguageCode.zh_Hans, value: '沙箱模式' },
        { languageCode: LanguageCode.en, value: 'Sandbox Mode' },
      ],
    },
  },

  /**
   * 创建支付
   * 当小程序端提交订单并选择微信支付时，Vendure会调用此方法
   *
   * 流程：
   * 1. 调用微信统一下单API获取prepay_id
   * 2. 生成JSAPI调起支付参数
   * 3. 返回Payment实体（状态为Authorized）
   *
   * @param ctx - 请求上下文
   * @param order - Vendure订单
   * @param amount - 支付金额
   * @param args - 支付方式配置参数
   * @param metadata - 额外元数据（包含openid等）
   * @returns 创建支付结果
   */
  createPayment: async (ctx, order, amount, args, metadata): Promise<CreatePaymentResult> => {
    // 从metadata中获取用户openid（由小程序前端传入）
    const openid = metadata?.openid as string;

    if (!openid) {
      return {
        amount: order.totalWithTax,
        state: 'Declined' as const,
        transactionId: '',
        errorMessage: '缺少用户openid，无法发起微信支付',
      };
    }

    // 验证订单金额
    if (amount !== order.totalWithTax) {
      return {
        amount: order.totalWithTax,
        state: 'Declined' as const,
        transactionId: '',
        errorMessage: '支付金额与订单金额不匹配',
      };
    }

    try {
      // 获取WechatPaySdkService实例
      // 注意：在PaymentHandler中需要通过ctx.injector获取服务实例
      const wechatPaySdk = ctx.injector.get(WechatPaySdkService);

      // 调用微信统一下单API
      // 金额需要从元（Vendure默认）转换为分（微信支付要求）
      const amountInCents = Math.round(order.totalWithTax / 100); // Vendure金额为分（整数）
      const unifiedOrderResult = await wechatPaySdk.unifiedOrder({
        outTradeNo: order.code,
        description: `校园商城订单-${order.code}`,
        amount: amountInCents,
        openid,
        notifyUrl: process.env.WECHAT_NOTIFY_URL || '',
        attach: JSON.stringify({ orderId: order.id, customerId: order.customer?.id }),
      });

      // 生成JSAPI调起支付参数
      const jsapiParams = wechatPaySdk.generateJsapiParams(unifiedOrderResult.prepayId);

      // 返回支付结果
      // 状态为Authorized，表示支付已创建等待用户确认
      return {
        amount: order.totalWithTax,
        state: 'Authorized' as const,
        transactionId: order.code,
        // 将JSAPI参数存储在metadata中，小程序端可获取后调起支付
        metadata: {
          prepayId: unifiedOrderResult.prepayId,
          jsapiParams: JSON.stringify(jsapiParams),
          appId: jsapiParams.appId,
          timeStamp: jsapiParams.timeStamp,
          nonceStr: jsapiParams.nonceStr,
          package: jsapiParams.package,
          signType: jsapiParams.signType,
          paySign: jsapiParams.paySign,
          // 支付过期时间：15分钟
          expireTime: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        },
      };
    } catch (error: any) {
      return {
        amount: order.totalWithTax,
        state: 'Declined' as const,
        transactionId: '',
        errorMessage: `微信支付下单失败: ${error.message}`,
      };
    }
  },

  /**
   * 结算支付
   * 当管理员在后台确认订单或收到微信回调后，Vendure会调用此方法
   *
   * 流程：
   * 1. 调用微信订单查询API确认支付状态
   * 2. 如果支付成功，将Payment状态更新为Settled
   *
   * @param ctx - 请求上下文
   * @param order - Vendure订单
   * @param payment - 支付记录
   * @param args - 支付方式配置参数
   * @returns 结算结果
   */
  settlePayment: async (ctx, order, payment, args): Promise<SettlePaymentResult> => {
    try {
      // 获取WechatPaySdkService实例
      const wechatPaySdk = ctx.injector.get(WechatPaySdkService);

      // 查询微信支付订单状态
      const queryResult = await wechatPaySdk.queryOrder(order.code);

      // 判断支付状态
      if (queryResult.tradeState === 'SUCCESS') {
        // 支付成功，更新Payment为Settled状态
        return {
          success: true,
          metadata: {
            transactionId: queryResult.transactionId,
            tradeState: queryResult.tradeState,
            bankType: queryResult.bankType,
            successTime: queryResult.successTime,
          },
        };
      } else if (queryResult.tradeState === 'NOTPAY') {
        // 未支付
        return {
          success: false,
          metadata: {
            tradeState: queryResult.tradeState,
          },
          errorMessage: '用户尚未完成支付',
        };
      } else if (queryResult.tradeState === 'CLOSED') {
        // 订单已关闭
        return {
          success: false,
          metadata: {
            tradeState: queryResult.tradeState,
          },
          errorMessage: '支付订单已关闭',
        };
      } else {
        // 其他状态
        return {
          success: false,
          metadata: {
            tradeState: queryResult.tradeState,
          },
          errorMessage: `支付状态异常: ${queryResult.tradeState}`,
        };
      }
    } catch (error: any) {
      return {
        success: false,
        errorMessage: `查询支付状态失败: ${error.message}`,
      };
    }
  },
});
