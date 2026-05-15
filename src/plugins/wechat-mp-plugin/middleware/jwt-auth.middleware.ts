/**
 * 模块：M7-微信小程序API
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 * 文件说明：JWT认证中间件
 * 功能：从请求头中提取token，验证并解析用户信息，附加到请求上下文
 */

import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import * as jwt from 'jsonwebtoken';
import { JWTPayload } from '../types';

/**
 * Express请求扩展接口
 * 附加JWT解析后的用户信息
 */
export interface AuthenticatedRequest extends Request {
  /** JWT解析后的用户信息 */
  user?: JWTPayload;
  /** 认证令牌 */
  token?: string;
}

/**
 * JWT认证中间件
 * 拦截HTTP请求，验证x-auth-token头中的JWT
 */
@Injectable()
export class JwtAuthMiddleware implements NestMiddleware {
  private readonly logger = console;
  // JWT密钥
  private readonly jwtSecret: string;

  constructor() {
    this.jwtSecret = process.env.JWT_SECRET || 'campus_mall_default_secret';
  }

  /**
   * 中间件入口
   * @param req - Express请求对象
   * @param res - Express响应对象
   * @param next - 下一个中间件
   */
  async use(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      // 1. 从请求头中提取token
      const authHeader = req.headers['x-auth-token'] || req.headers['authorization'];

      if (!authHeader) {
        // 没有token的请求直接放行（允许匿名访问）
        return next();
      }

      // 2. 处理Bearer token格式
      const token = typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.substring(7)
        : authHeader as string;

      if (!token) {
        return next();
      }

      // 3. 验证token
      const payload = jwt.verify(token, this.jwtSecret, {
        clockTolerance: 60, // 60秒时钟容差
      }) as JWTPayload;

      // 4. 确认token类型为access token
      if (payload.type !== 'access') {
        Logger.warn(`JWT类型不匹配: expected=access, got=${payload.type}`);
        return next();
      }

      // 5. 将用户信息附加到请求对象
      req.user = payload;
      req.token = token;

      Logger.log(`JWT认证成功: customerId=${payload.sub}`);
    } catch (error) {
      // token验证失败不阻止请求，仅记录日志
      // 后续业务逻辑中可以根据req.user是否存在来判断是否已登录
      Logger.warn(`JWT验证失败: ${(error as Error).message}`);
    }

    next();
  }
}
