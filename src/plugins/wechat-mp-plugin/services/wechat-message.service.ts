/**
 * 模块：M7-微信小程序API
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 * 文件说明：微信小程序消息通知服务
 * 功能：发送订阅消息、订单状态变更通知、发货通知、退款通知、自提提醒
 */

import { Injectable, OnModuleInit } from '@nestjs/common';
import { Customer, Order, Logger, LanguageCode } from '@vendure/core';
import axios from 'axios';
import { SubscribeMessageParams, SubscribeMessageDataItem } from '../types';

/**
 * 微信订阅消息模板ID常量
 */
const MESSAGE_TEMPLATES = {
  // 订单支付成功通知
  ORDER_PAID: 'ORDER_PAID_TEMPLATE_ID_PLACEHOLDER',
  // 商品发货通知
  DELIVERY: 'DELIVERY_TEMPLATE_ID_PLACEHOLDER',
  // 退款成功通知
  REFUND: 'REFUND_TEMPLATE_ID_PLACEHOLDER',
  // 自提码提醒
  PICKUP_CODE: 'PICKUP_CODE_TEMPLATE_ID_PLACEHOLDER',
};

/**
 * 微信access_token缓存
 */
interface TokenCache {
  token: string;
  expiresAt: number;
}

/**
 * 微信小程序消息通知服务
 */
@Injectable()
export class WechatMessageService implements OnModuleInit {
  private readonly loggerContext = 'WechatMessageService';

  // 微信小程序配置
  private readonly mpAppId: string;
  private readonly mpSecret: string;

  // access_token缓存
  private tokenCache: TokenCache | null = null;
  // token提前刷新时间（5分钟）
  private readonly TOKEN_REFRESH_AHEAD = 5 * 60 * 1000;

  constructor() {
    this.mpAppId = process.env.WECHAT_MP_APPID || '';
    this.mpSecret = process.env.WECHAT_MP_SECRET || '';
  }

  onModuleInit() {
    if (!this.mpAppId || !this.mpSecret) {
      Logger.warn('微信小程序配置不完整，消息通知功能将不可用', 'WechatMessageService');
    }
  }

  /**
   * 获取微信小程序access_token
   * access_token是调用微信接口的全局凭证，需要缓存复用
   * @returns access_token字符串
   */
  private async getAccessToken(): Promise<string> {
    const now = Date.now();

    // 检查缓存的token是否仍有效
    if (this.tokenCache && this.tokenCache.expiresAt > now + this.TOKEN_REFRESH_AHEAD) {
      Logger.debug('使用缓存的access_token', 'WechatMessageService');
      return this.tokenCache.token;
    }

    // 请求新的access_token
    const url = 'https://api.weixin.qq.com/cgi-bin/token';
    try {
      const response = await axios.get(url, {
        params: {
          grant_type: 'client_credential',
          appid: this.mpAppId,
          secret: this.mpSecret,
        },
        timeout: 10000,
      });

      if (response.data.errcode) {
        Logger.error(`获取access_token失败: [${response.data.errcode}] ${response.data.errmsg}`, 'WechatMessageService');
        throw new Error(`微信接口错误: ${response.data.errmsg}`);
      }

      const token = response.data.access_token;
      const expiresIn = response.data.expires_in * 1000; // 转换为毫秒

      // 缓存token
      this.tokenCache = {
        token,
        expiresAt: now + expiresIn,
      };

      Logger.debug(`获取新的access_token成功，有效期${response.data.expires_in}秒`, 'WechatMessageService');
      return token;
    } catch (error) {
      Logger.error(`获取access_token失败: ${error.message}`, 'WechatMessageService');
      throw new Error('获取微信access_token失败');
    }
  }

  /**
   * 发送微信小程序订阅消息
   * @param openid - 接收者的微信openid
   * @param templateId - 模板ID
   * @param data - 模板数据
   * @param page - 点击后跳转的页面路径（可选）
   */
  async sendSubscribeMessage(
    openid: string,
    templateId: string,
    data: Record<string, SubscribeMessageDataItem>,
    page?: string,
  ): Promise<void> {
    try {
      const accessToken = await this.getAccessToken();
      const url = `https://api.weixin.qq.com/cgi-bin/message/subscribe/send?access_token=${accessToken}`;

      const params: SubscribeMessageParams = {
        touser: openid,
        template_id: templateId,
        page,
        data,
        miniprogram_state: process.env.NODE_ENV === 'production' ? 'formal' : 'developer',
        lang: LanguageCode.zh_CN,
      };

      const response = await axios.post(url, params, {
        timeout: 10000,
      });

      if (response.data.errcode !== 0) {
        Logger.error(`发送订阅消息失败: [${response.data.errcode}] ${response.data.errmsg}`, 'WechatMessageService');
        // 不抛出异常，避免影响主业务流程
        return;
      }

      Logger.log(`订阅消息发送成功: openid=${openid}, templateId=${templateId}`, 'WechatMessageService');
    } catch (error) {
      // 发送消息失败不应影响主业务流程，仅记录日志
      Logger.error(`发送订阅消息异常: ${error.message}`, 'WechatMessageService');
    }
  }

  /**
   * 从Customer获取openid
   * @param customer - Customer实体
   * @returns openid或null
   */
  private getOpenid(customer: Customer): string | null {
    const customFields = customer.customFields as any;
    return customFields?.openid || null;
  }

  /**
   * 格式化金额为字符串（元）
   * @param amount - 金额（分）
   * @returns 格式化后的金额字符串
   */
  private formatAmount(amount: number): string {
    return (amount / 100).toFixed(2);
  }

  /**
   * 发送订单状态变更通知（支付成功）
   * @param customer - 客户实体
   * @param order - 订单实体
   */
  async sendOrderStatusNotification(customer: Customer, order: Order): Promise<void> {
    const openid = this.getOpenid(customer);
    if (!openid) {
      Logger.warn(`Customer ${customer.id} 没有openid，无法发送通知`, 'WechatMessageService');
      return;
    }

    const data: Record<string, SubscribeMessageDataItem> = {
      // 订单编号
      character_string1: { value: order.code },
      // 订单状态
      phrase2: { value: '已支付' },
      // 支付金额
      amount3: { value: this.formatAmount(order.totalWithTax) },
      // 支付时间
      time4: { value: new Date().toLocaleString('zh-CN') },
      // 备注
      thing5: { value: '您的订单已支付成功，我们将尽快为您发货' },
    };

    await this.sendSubscribeMessage(
      openid,
      MESSAGE_TEMPLATES.ORDER_PAID,
      data,
      `/pages/order/detail?id=${order.id}`,
    );
  }

  /**
   * 发送发货通知
   * @param customer - 客户实体
   * @param order - 订单实体
   */
  async sendDeliveryNotification(customer: Customer, order: Order): Promise<void> {
    const openid = this.getOpenid(customer);
    if (!openid) {
      Logger.warn(`Customer ${customer.id} 没有openid，无法发送通知`, 'WechatMessageService');
      return;
    }

    // 获取物流单号（从订单fulfillments中获取）
    const trackingCode = order.shippingLines?.[0]?.shippingMethod?.name || '暂无';

    const data: Record<string, SubscribeMessageDataItem> = {
      // 快递单号
      character_string1: { value: order.code },
      // 快递公司
      name2: { value: trackingCode },
      // 收货地址
      thing4: {
        value: order.shippingAddress?.streetLine1 || '校园配送',
      },
      // 发货时间
      time5: { value: new Date().toLocaleString('zh-CN') },
      // 备注
      thing6: { value: '您的商品已发货，请注意查收' },
    };

    await this.sendSubscribeMessage(
      openid,
      MESSAGE_TEMPLATES.DELIVERY,
      data,
      `/pages/order/detail?id=${order.id}`,
    );
  }

  /**
   * 发送退款通知
   * @param customer - 客户实体
   * @param order - 订单实体
   */
  async sendRefundNotification(customer: Customer, order: Order): Promise<void> {
    const openid = this.getOpenid(customer);
    if (!openid) {
      Logger.warn(`Customer ${customer.id} 没有openid，无法发送通知`, 'WechatMessageService');
      return;
    }

    const data: Record<string, SubscribeMessageDataItem> = {
      // 订单编号
      character_string1: { value: order.code },
      // 退款金额
      amount2: { value: this.formatAmount(order.totalWithTax) },
      // 退款原因
      thing3: { value: '用户申请退款' },
      // 退款时间
      time4: { value: new Date().toLocaleString('zh-CN') },
      // 备注
      thing6: { value: '退款将在3-5个工作日内原路返回' },
    };

    await this.sendSubscribeMessage(
      openid,
      MESSAGE_TEMPLATES.REFUND,
      data,
      `/pages/order/detail?id=${order.id}`,
    );
  }

  /**
   * 发送自提提醒
   * @param customer - 客户实体
   * @param order - 订单实体
   */
  async sendPickupReminder(customer: Customer, order: Order): Promise<void> {
    const openid = this.getOpenid(customer);
    if (!openid) {
      Logger.warn(`Customer ${customer.id} 没有openid，无法发送通知`, 'WechatMessageService');
      return;
    }

    // 获取自提码（从订单自定义字段中获取）
    const customFields = (order as any).customFields;
    const pickupCode = customFields?.pickupCode || '000000';

    const data: Record<string, SubscribeMessageDataItem> = {
      // 自提点名称
      thing1: { value: customFields?.pickupPointName || '校园自提点' },
      // 自提码
      character_string2: { value: pickupCode },
      // 商品名称
      thing4: {
        value: order.lines.map((l) => l.productVariant.name).join(', ').substring(0, 20),
      },
      // 自提地址
      thing7: { value: customFields?.pickupAddress || '请到指定自提点领取' },
    };

    await this.sendSubscribeMessage(
      openid,
      MESSAGE_TEMPLATES.PICKUP_CODE,
      data,
      `/pages/order/detail?id=${order.id}`,
    );
  }
}
