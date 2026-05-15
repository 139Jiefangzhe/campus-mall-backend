/**
 * 模块：M6-支付集成
 * 文件：微信支付回调Resolver
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 *
 * 功能说明：
 * 提供GraphQL接口接收微信支付异步回调通知。
 * 注意：微信支付回调实际走HTTP POST方式（非GraphQL），
 * 本Resolver主要用于内部测试和调试场景。
 * 生产环境建议使用专门的RESTful Controller处理回调。
 */

import { Resolver, Mutation, Args } from '@nestjs/graphql';
import { Logger } from '@vendure/core';
import { WechatNotifyService, NotifyResponse } from '../services/wechat-notify.service';

/**
 * 回调请求参数
 */
class PaymentNotifyArgs {
  /** HTTP请求头 */
  headers: Record<string, string>;
  /** 请求体原始字符串 */
  body: string;
}

/**
 * 退款回调请求参数
 */
class RefundNotifyArgs {
  /** HTTP请求头 */
  headers: Record<string, string>;
  /** 请求体原始字符串 */
  body: string;
}

@Resolver()
export class WechatNotifyResolver {
  private readonly loggerContext = 'WechatNotifyResolver';

  constructor(private readonly notifyService: WechatNotifyService) {}

  /**
   * 处理微信支付结果通知
   * 供内部调试使用，实际生产环境通过RESTful接口接收回调
   *
   * @param args - 回调参数（headers和body）
   * @returns 处理结果
   */
  @Mutation(() => NotifyResponseGqlType)
  async wechatPaymentNotify(
    @Args('headers') headers: Record<string, string>,
    @Args('body') body: string,
  ): Promise<NotifyResponse> {
    Logger.info('[NotifyResolver] 收到支付回调请求', this.loggerContext);
    return this.notifyService.handlePaymentNotify(headers, body);
  }

  /**
   * 处理微信退款结果通知
   * 供内部调试使用，实际生产环境通过RESTful接口接收回调
   *
   * @param headers - HTTP请求头
   * @param body - 请求体原始字符串
   * @returns 处理结果
   */
  @Mutation(() => NotifyResponseGqlType)
  async wechatRefundNotify(
    @Args('headers') headers: Record<string, string>,
    @Args('body') body: string,
  ): Promise<NotifyResponse> {
    Logger.info('[NotifyResolver] 收到退款回调请求', this.loggerContext);
    return this.notifyService.handleRefundNotify(headers, body);
  }
}

/**
 * GraphQL响应类型（用于类型注册）
 */
export class NotifyResponseGqlType {
  code: string;
  message: string;
}
