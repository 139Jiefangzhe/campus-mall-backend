/**
 * 模块：M6-支付集成
 * 文件：微信支付回调控制器
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 *
 * 功能说明：
 * 提供RESTful接口接收微信支付异步回调通知。
 * 微信支付回调走HTTP POST方式，不使用GraphQL。
 * 包括：支付结果通知、退款结果通知。
 *
 * 注意：
 * - 回调地址需在Admin后台配置为通知地址
 * - 该地址需为HTTPS（微信要求）
 * - 需确保服务器可被微信服务器访问
 */

import { Body, Controller, Headers, HttpStatus, Post, Res } from '@nestjs/common';
import { Logger } from '@vendure/core';
import { Request, Response } from 'express';
import { WechatNotifyService } from '../services/wechat-notify.service';

@Controller('payments/wechat')
export class WechatNotifyController {
  

  constructor(private readonly notifyService: WechatNotifyService) {}

  /**
   * 接收微信支付结果通知
   * 对应微信API：POST {notify_url}
   *
   * 微信会在用户支付完成后，向此地址发送支付结果通知。
   * 无论处理成功或失败，都需返回HTTP 200状态码和JSON响应。
   *
   * @param headers - HTTP请求头（包含Wechatpay-Signature等）
   * @param body - 请求体原始字符串
   * @param res - HTTP响应对象
   */
  @Post('notify')
  async paymentNotify(
    @Headers() headers: Record<string, string>,
    @Body() body: any,
    @Res() res: Response,
  ): Promise<void> {
    Logger.log('[NotifyController] 收到微信支付回调');

    try {
      // 将body对象转回JSON字符串（用于验签）
      const bodyString = typeof body === 'string' ? body : JSON.stringify(body);

      // 处理回调
      const result = await this.notifyService.handlePaymentNotify(headers, bodyString);

      // 返回响应（微信要求返回JSON格式）
      res.status(HttpStatus.OK).json({
        code: result.code,
        message: result.message,
      });
    } catch (error: any) {
      Logger.error('[NotifyController] 处理支付回调异常', error.stack);
      // 即使异常也返回200，避免微信无限重试
      res.status(HttpStatus.OK).json({
        code: 'SUCCESS',
        message: 'OK',
      });
    }
  }

  /**
   * 接收微信退款结果通知
   * 对应微信API：POST {refund_notify_url}
   *
   * @param headers - HTTP请求头
   * @param body - 请求体
   * @param res - HTTP响应对象
   */
  @Post('refund-notify')
  async refundNotify(
    @Headers() headers: Record<string, string>,
    @Body() body: any,
    @Res() res: Response,
  ): Promise<void> {
    Logger.log('[NotifyController] 收到微信退款回调');

    try {
      const bodyString = typeof body === 'string' ? body : JSON.stringify(body);
      const result = await this.notifyService.handleRefundNotify(headers, bodyString);

      res.status(HttpStatus.OK).json({
        code: result.code,
        message: result.message,
      });
    } catch (error: any) {
      Logger.error('[NotifyController] 处理退款回调异常', error.stack);
      res.status(HttpStatus.OK).json({
        code: 'SUCCESS',
        message: 'OK',
      });
    }
  }

  /**
   * 健康检查接口
   * 用于验证回调接口是否正常工作
   */
  @Post('health')
  healthCheck(@Res() res: Response): void {
    res.status(HttpStatus.OK).json({
      status: 'ok',
      service: 'wechat-pay-notify',
      timestamp: new Date().toISOString(),
    });
  }
}
