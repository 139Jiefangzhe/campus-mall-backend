/**
 * 模块：M7-微信小程序API
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 * 文件说明：微信小程序登录鉴权服务
 * 功能：处理微信code2Session、Customer关联、JWT签发与刷新
 */

import { Injectable, OnModuleInit } from '@nestjs/common';
import {
  TransactionalConnection,
  CustomerService,
  Customer,
  ID,
  RequestContext,
  Logger,
} from '@vendure/core';
import { Repository } from 'typeorm';
import axios from 'axios';
import * as jwt from 'jsonwebtoken';
import { WechatSession, WechatLoginResult, JWTPayload } from '../types';

/**
 * 微信登录鉴权服务
 * 负责微信小程序登录全流程处理
 */
@Injectable()
export class WechatAuthService implements OnModuleInit {
  private readonly loggerContext = 'WechatAuthService';

  // JWT密钥，从环境变量获取
  private readonly jwtSecret: string;
  // 微信小程序APPID
  private readonly mpAppId: string;
  // 微信小程序Secret
  private readonly mpSecret: string;

  // Customer自定义字段中存储openid的字段名
  private readonly OPENID_FIELD = 'openid';
  // Access Token有效期：2小时
  private readonly ACCESS_TOKEN_EXPIRES = '2h';
  private readonly ACCESS_TOKEN_EXPIRES_SECONDS = 7200;
  // Refresh Token有效期：30天
  private readonly REFRESH_TOKEN_EXPIRES = '30d';

  constructor(
    private connection: TransactionalConnection,
    private customerService: CustomerService,
  ) {
    this.jwtSecret = process.env.JWT_SECRET || 'campus_mall_default_secret';
    this.mpAppId = process.env.WECHAT_MP_APPID || '';
    this.mpSecret = process.env.WECHAT_MP_SECRET || '';
  }

  /**
   * 模块初始化检查
   */
  onModuleInit() {
    if (!this.mpAppId || !this.mpSecret) {
      Logger.warn('微信小程序APPID或SECRET未配置，微信登录功能将不可用', 'WechatAuthService');
    }
    if (!this.jwtSecret) {
      Logger.error('JWT_SECRET未配置，Token签发功能将不可用', 'WechatAuthService');
    }
  }

  /**
   * 微信小程序登录
   * @param code - 小程序登录接口获取的临时code
   * @returns 登录结果，包含token和customer信息
   */
  async wechatLogin(code: string): Promise<WechatLoginResult> {
    try {
      // 1. 调用微信code2Session接口获取openid
      const session = await this.code2Session(code);
      if (session.errcode) {
        Logger.error(`微信接口错误: [${session.errcode}] ${session.errmsg}`, 'WechatAuthService');
        throw new Error(`微信登录失败: ${session.errmsg}`);
      }

      // 2. 根据openid查找或创建Customer
      const customer = await this.findOrCreateCustomer(session.openid);

      // 3. 生成JWT Token
      const tokens = await this.generateTokens(customer, session.openid);

      Logger.log(`用户登录成功: customerId=${customer.id}, openid=${session.openid}`, 'WechatAuthService');

      return {
        ...tokens,
        customer,
      };
    } catch (error) {
      Logger.error(`微信登录处理失败: ${error.message}`, error.stack, 'WechatAuthService');
      throw error;
    }
  }

  /**
   * 刷新Token
   * @param refreshToken - 刷新令牌
   * @returns 新的登录结果
   */
  async refreshToken(refreshToken: string): Promise<WechatLoginResult> {
    try {
      // 1. 验证refresh token
      const payload = jwt.verify(refreshToken, this.jwtSecret, {
        clockTolerance: 60, // 60秒时钟容差
      }) as JWTPayload;

      // 2. 确认token类型为refresh
      if (payload.type !== 'refresh') {
        throw new Error('Invalid token type');
      }

      // 3. 查找Customer
      const customer = await this.customerService.findOne(
        null as any, // RequestContext在刷新token时不需要
        payload.sub,
      );

      if (!customer) {
        throw new Error('Customer not found');
      }

      // 4. 生成新的token对
      const tokens = await this.generateTokens(customer, payload.openid);

      Logger.log(`Token刷新成功: customerId=${customer.id}`, 'WechatAuthService');

      return {
        ...tokens,
        customer,
      };
    } catch (error) {
      Logger.error(`Token刷新失败: ${error.message}`, 'WechatAuthService');
      throw new Error('刷新令牌无效或已过期');
    }
  }

  /**
   * 解析并验证JWT
   * @param token - Access token字符串
   * @returns JWT Payload
   */
  async verifyToken(token: string): Promise<JWTPayload> {
    try {
      // 去掉Bearer前缀
      const tokenStr = token.startsWith('Bearer ') ? token.substring(7) : token;

      // 验证token
      const payload = jwt.verify(tokenStr, this.jwtSecret, {
        clockTolerance: 60,
      }) as JWTPayload;

      // 确认token类型为access
      if (payload.type !== 'access') {
        throw new Error('Invalid token type');
      }

      return payload;
    } catch (error) {
      Logger.error(`Token验证失败: ${error.message}`, 'WechatAuthService');
      throw new Error('访问令牌无效或已过期');
    }
  }

  /**
   * 调用微信code2Session接口
   * @param code - 小程序登录code
   * @returns 微信会话信息
   */
  private async code2Session(code: string): Promise<WechatSession> {
    const url = 'https://api.weixin.qq.com/sns/jscode2session';

    try {
      const response = await axios.get(url, {
        params: {
          appid: this.mpAppId,
          secret: this.mpSecret,
          js_code: code,
          grant_type: 'authorization_code',
        },
        timeout: 10000, // 10秒超时
      });

      Logger.debug(`code2Session响应: ${JSON.stringify(response.data)}`, 'WechatAuthService');

      return response.data as WechatSession;
    } catch (error) {
      Logger.error(`code2Session请求失败: ${error.message}`, 'WechatAuthService');
      throw new Error('调用微信接口失败');
    }
  }

  /**
   * 根据openid查找或创建Customer
   * @param openid - 微信用户openid
   * @returns Customer实体
   */
  private async findOrCreateCustomer(openid: string): Promise<Customer> {
    // 1. 先通过自定义字段查找Customer
    const customerRepo = this.connection.rawConnection.getRepository(Customer);

    // 通过raw query查找带openid customField的Customer
    // 这里使用JSON查询来查找自定义字段
    const customers = await customerRepo
      .createQueryBuilder('customer')
      .leftJoinAndSelect('customer.user', 'user')
      .where(
        `customer.customFields ::jsonb @> :openidFilter`,
        { openidFilter: JSON.stringify({ openid }) },
      )
      .getMany();

    if (customers.length > 0) {
      Logger.debug(`找到已有Customer: id=${customers[0].id}`, 'WechatAuthService');
      return customers[0];
    }

    // 2. 未找到则创建新Customer
    Logger.log(`创建新Customer, openid=${openid}`, 'WechatAuthService');

    // 创建Customer，使用openid作为标识
    // 先创建Vendure的User（匿名用户）
    const newCustomer = customerRepo.create({
      title: '',
      firstName: `微信用户_${openid.substring(0, 8)}`,
      lastName: '',
      phoneNumber: '',
      emailAddress: `wx_${openid}@wechat.mp`,
      customFields: {
        openid: openid,
      },
    });

    const savedCustomer = await customerRepo.save(newCustomer);
    Logger.log(`新Customer创建成功: id=${savedCustomer.id}`, 'WechatAuthService');

    return savedCustomer;
  }

  /**
   * 生成JWT Token对
   * @param customer - Customer实体
   * @param openid - 微信openid
   * @returns Token对和过期时间
   */
  private async generateTokens(
    customer: Customer,
    openid: string,
  ): Promise<{ token: string; refreshToken: string; expiresIn: number }> {
    const now = Math.floor(Date.now() / 1000);

    // Access Token payload
    const payload: JWTPayload = {
      sub: customer.id.toString(),
      openid: openid,
      iat: now,
      exp: now + this.ACCESS_TOKEN_EXPIRES_SECONDS,
      type: 'access',
    };

    // 签发access token
    const token = jwt.sign(payload, this.jwtSecret, {
      expiresIn: this.ACCESS_TOKEN_EXPIRES,
    });

    // Refresh Token payload（类型不同，过期时间不同）
    const refreshPayload: JWTPayload = {
      ...payload,
      type: 'refresh',
      exp: now + 30 * 24 * 60 * 60, // 30天
    };

    // 签发refresh token
    const refreshToken = jwt.sign(refreshPayload, this.jwtSecret, {
      expiresIn: this.REFRESH_TOKEN_EXPIRES,
    });

    return {
      token,
      refreshToken,
      expiresIn: this.ACCESS_TOKEN_EXPIRES_SECONDS,
    };
  }
}
