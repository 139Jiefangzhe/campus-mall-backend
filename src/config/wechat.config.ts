/**
 * ============================================================================
 * 模块名: 微信配置
 * 作者: Campus Mall Team
 * 创建日期: 2024-01-15
 * 描述: 微信小程序和微信支付相关配置，包括小程序登录和支付接口参数
 * ============================================================================
 */

import { Logger } from '@vendure/core';
import { WECHAT_PAY_BASE_URL, WECHAT_MP_AUTH_URL, WECHAT_MP_TOKEN_URL } from '@common/constants';

/**
 * 微信支付配置接口
 */
export interface WechatPayConfig {
  /** 微信应用ID（公众号/小程序appId） */
  appId: string;
  /** 商户号 */
  mchId: string;
  /** API密钥（V2版本） */
  apiKey: string;
  /** API V3密钥 */
  apiV3Key: string;
  /** 商户证书序列号 */
  certSerialNo: string;
  /** 商户私钥路径 */
  privateKeyPath: string;
  /** 支付回调通知地址 */
  notifyUrl: string;
  /** 支付接口基础URL */
  baseUrl: string;
}

/**
 * 微信小程序配置接口
 */
export interface WechatMpConfig {
  /** 小程序AppID */
  appId: string;
  /** 小程序AppSecret */
  secret: string;
  /** 小程序登录授权URL */
  authUrl: string;
  /** AccessToken获取URL */
  tokenUrl: string;
}

/**
 * 完整微信配置接口
 */
export interface WechatConfig {
  /** 支付配置 */
  pay: WechatPayConfig;
  /** 小程序配置 */
  mp: WechatMpConfig;
}

/**
 * 从环境变量读取微信支付配置
 * @returns 微信支付配置
 */
export function getWechatPayConfig(): WechatPayConfig {
  const config: WechatPayConfig = {
    appId: process.env.WECHAT_APPID || '',
    mchId: process.env.WECHAT_MCH_ID || '',
    apiKey: process.env.WECHAT_API_KEY || '',
    apiV3Key: process.env.WECHAT_API_V3_KEY || '',
    certSerialNo: process.env.WECHAT_CERT_SERIAL_NO || '',
    privateKeyPath: process.env.WECHAT_PRIVATE_KEY_PATH || '',
    notifyUrl: process.env.WECHAT_NOTIFY_URL || '',
    baseUrl: WECHAT_PAY_BASE_URL,
  };

  // 验证必要配置
  if (!config.appId || !config.mchId) {
    Logger.warn('微信支付配置不完整，请在环境变量中设置 WECHAT_APPID 和 WECHAT_MCH_ID');
  }

  return config;
}

/**
 * 从环境变量读取微信小程序配置
 * @returns 微信小程序配置
 */
export function getWechatMpConfig(): WechatMpConfig {
  const config: WechatMpConfig = {
    appId: process.env.WECHAT_MP_APPID || '',
    secret: process.env.WECHAT_MP_SECRET || '',
    authUrl: WECHAT_MP_AUTH_URL,
    tokenUrl: WECHAT_MP_TOKEN_URL,
  };

  // 验证必要配置
  if (!config.appId || !config.secret) {
    Logger.warn(
      '微信小程序配置不完整，请在环境变量中设置 WECHAT_MP_APPID 和 WECHAT_MP_SECRET',
    );
  }

  return config;
}

/**
 * 获取完整微信配置
 * @returns 微信配置对象
 */
export function getWechatConfig(): WechatConfig {
  return {
    pay: getWechatPayConfig(),
    mp: getWechatMpConfig(),
  };
}

/**
 * 检查微信支付配置是否完整
 * @returns 配置是否完整
 */
export function isWechatPayConfigValid(): boolean {
  const config = getWechatPayConfig();
  return !!(
    config.appId &&
    config.mchId &&
    config.apiKey &&
    config.notifyUrl
  );
}

/**
 * 检查微信小程序配置是否完整
 * @returns 配置是否完整
 */
export function isWechatMpConfigValid(): boolean {
  const config = getWechatMpConfig();
  return !!(config.appId && config.secret);
}

/**
 * 构建微信小程序登录URL
 * @param code - 小程序登录code
 * @returns 完整的code2Session请求URL
 */
export function buildMpAuthUrl(code: string): string {
  const mpConfig = getWechatMpConfig();
  const url = new URL(mpConfig.authUrl);
  url.searchParams.append('appid', mpConfig.appId);
  url.searchParams.append('secret', mpConfig.secret);
  url.searchParams.append('js_code', code);
  url.searchParams.append('grant_type', 'authorization_code');
  return url.toString();
}

/**
 * 构建微信AccessToken获取URL
 * @returns 完整的token请求URL
 */
export function buildMpTokenUrl(): string {
  const mpConfig = getWechatMpConfig();
  const url = new URL(mpConfig.tokenUrl);
  url.searchParams.append('appid', mpConfig.appId);
  url.searchParams.append('secret', mpConfig.secret);
  url.searchParams.append('grant_type', 'client_credential');
  return url.toString();
}

/**
 * 获取微信支付V3请求签名
 * @param method - HTTP方法
 * @param url - 请求路径
 * @param timestamp - 时间戳
 * @param nonceStr - 随机字符串
 * @param body - 请求体
 * @returns 待签名字符串
 */
export function buildPayV3SignMessage(
  method: string,
  url: string,
  timestamp: string,
  nonceStr: string,
  body: string = '',
): string {
  return [method.toUpperCase(), url, timestamp, nonceStr, body].join('\n') + '\n';
}

/**
 * 获取支付配置信息（脱敏，用于日志输出）
 * @returns 脱敏后的配置信息
 */
export function getWechatPayInfo(): string {
  const config = getWechatPayConfig();
  return `mchId: ${config.mchId}, appId: ${config.appId}, notifyUrl: ${config.notifyUrl}`;
}
