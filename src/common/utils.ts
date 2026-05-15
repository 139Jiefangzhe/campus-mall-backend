/**
 * ============================================================================
 * 模块名: 工具函数
 * 作者: Campus Mall Team
 * 创建日期: 2024-01-15
 * 描述: 校园商城通用工具函数库，包括自提码生成、密码加密、金额转换、订单号生成等
 * ============================================================================
 */

import * as crypto from 'crypto';
import * as jwt from 'jsonwebtoken';
import { JWTPayload } from './types';
import {
  PICKUP_CODE_LENGTH,
  PICKUP_CODE_CHARSET,
  COUPON_CODE_LENGTH,
  COUPON_CODE_CHARSET,
  ORDER_CODE_PREFIX,
  POINT_TO_YUAN_RATIO,
} from './constants';

// ==================== 随机码生成工具 ====================

/**
 * 生成指定长度的随机字符串
 * @param length - 字符串长度
 * @param charset - 字符集
 * @returns 随机字符串
 */
export function generateRandomCode(length: number, charset: string): string {
  let result = '';
  const charsetLength = charset.length;
  // 使用crypto生成安全的随机数
  const randomBytes = crypto.randomBytes(length);
  for (let i = 0; i < length; i++) {
    result += charset[randomBytes[i] % charsetLength];
  }
  return result;
}

/**
 * 生成6位自提码
 * 排除易混淆字符（0/O, 1/I/L），确保用户体验
 * @returns 6位大写自提码
 */
export function generatePickupCode(): string {
  return generateRandomCode(PICKUP_CODE_LENGTH, PICKUP_CODE_CHARSET);
}

/**
 * 生成优惠券码
 * @returns 10位大写优惠券码
 */
export function generateCouponCode(): string {
  return generateRandomCode(COUPON_CODE_LENGTH, COUPON_CODE_CHARSET);
}

/**
 * 生成唯一订单号
 * 格式: CM + 年月日(8位) + 随机码(6位)
 * 示例: CM20240115000001
 * @returns 订单号字符串
 */
export function generateOrderCode(): string {
  const now = new Date();
  // 年月日部分: 20240115
  const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
  // 时间戳后4位 + 随机2位
  const timeSuffix = Date.now().toString(36).slice(-4).toUpperCase();
  const randomPart = generateRandomCode(2, PICKUP_CODE_CHARSET);
  return `${ORDER_CODE_PREFIX}${dateStr}${timeSuffix}${randomPart}`;
}

/**
 * 生成带前缀的唯一ID
 * @param prefix - ID前缀
 * @returns 唯一ID字符串
 */
export function generatePrefixedId(prefix: string): string {
  const timestamp = Date.now().toString(36);
  const random = crypto.randomBytes(4).toString('hex').slice(0, 6);
  return `${prefix}_${timestamp}${random}`;
}

// ==================== 密码加密工具 ====================

/**
 * 使用PBKDF2加密密码
 * @param password - 明文密码
 * @returns 加密后的密码字符串（salt:hash格式）
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
  return `${salt}:${hash}`;
}

/**
 * 验证密码
 * @param password - 明文密码
 * @param hashedPassword - 加密后的密码（salt:hash格式）
 * @returns 是否匹配
 */
export function verifyPassword(password: string, hashedPassword: string): boolean {
  const [salt, hash] = hashedPassword.split(':');
  const verifyHash = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
  return hash === verifyHash;
}

/**
 * 生成随机密码
 * @param length - 密码长度（默认12）
 * @returns 随机密码
 */
export function generateRandomPassword(length: number = 12): string {
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%';
  return generateRandomCode(length, charset);
}

// ==================== 金额转换工具 ====================

/**
 * 元转分
 * 微信支付接口要求金额单位为分
 * @param yuan - 金额（元），支持小数
 * @returns 金额（分），整数
 */
export function yuanToFen(yuan: number): number {
  return Math.round(yuan * 100);
}

/**
 * 分转元
 * @param fen - 金额（分）
 * @returns 金额（元），保留2位小数
 */
export function fenToYuan(fen: number): number {
  return Number((fen / 100).toFixed(2));
}

/**
 * 积分转金额
 * @param points - 积分数
 * @returns 对应金额（元）
 */
export function pointsToYuan(points: number): number {
  return Number((points / POINT_TO_YUAN_RATIO).toFixed(2));
}

/**
 * 金额转积分
 * @param yuan - 金额（元）
 * @returns 对应积分数
 */
export function yuanToPoints(yuan: number): number {
  return Math.round(yuan * POINT_TO_YUAN_RATIO);
}

// ==================== 日期时间工具 ====================

/**
 * 格式化日期为字符串
 * @param date - 日期对象或时间戳
 * @param format - 格式模板，默认 'YYYY-MM-DD HH:mm:ss'
 * @returns 格式化后的日期字符串
 */
export function formatDate(
  date: Date | number | string = new Date(),
  format: string = 'YYYY-MM-DD HH:mm:ss',
): string {
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) {
    return '';
  }

  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const seconds = String(d.getSeconds()).padStart(2, '0');
  const milliseconds = String(d.getMilliseconds()).padStart(3, '0');

  return format
    .replace('YYYY', String(year))
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hours)
    .replace('mm', minutes)
    .replace('ss', seconds)
    .replace('SSS', milliseconds);
}

/**
 * 获取指定天数后的日期
 * @param days - 天数（可为负数表示前N天）
 * @param fromDate - 起始日期（默认当前时间）
 * @returns 计算后的日期
 */
export function addDays(days: number, fromDate: Date = new Date()): Date {
  const result = new Date(fromDate);
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * 获取指定分钟后的时间戳
 * @param minutes - 分钟数
 * @returns 未来时间戳（毫秒）
 */
export function addMinutesTimestamp(minutes: number): number {
  return Date.now() + minutes * 60 * 1000;
}

/**
 * 检查日期是否已过期
 * @param date - 目标日期
 * @returns 是否已过期
 */
export function isExpired(date: Date | string): boolean {
  return new Date(date).getTime() < Date.now();
}

// ==================== JWT 工具 ====================

/**
 * 生成JWT Token
 * @param payload - Token载荷
 * @param secret - 密钥
 * @param expiresIn - 有效期
 * @returns JWT字符串
 */
export function generateJWT(
  payload: Omit<JWTPayload, 'iat' | 'exp'>,
  secret: string,
  expiresIn: string = '7d',
): string {
  return jwt.sign(payload, secret, { expiresIn });
}

/**
 * 验证JWT Token
 * @param token - JWT字符串
 * @param secret - 密钥
 * @returns 解析后的Payload
 * @throws TokenExpiredError | JsonWebTokenError
 */
export function verifyJWT(token: string, secret: string): JWTPayload {
  return jwt.verify(token, secret) as JWTPayload;
}

// ==================== 数据验证工具 ====================

/**
 * 验证手机号格式（中国大陆）
 * @param phone - 手机号
 * @returns 是否有效
 */
export function isValidPhone(phone: string): boolean {
  return /^1[3-9]\d{9}$/.test(phone);
}

/**
 * 验证邮箱格式
 * @param email - 邮箱地址
 * @returns 是否有效
 */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * 验证是否为有效的MongoDB/ObjectID风格ID（24位十六进制）
 * Vendure使用此格式的ID
 * @param id - ID字符串
 * @returns 是否有效
 */
export function isValidVendureId(id: string): boolean {
  return /^[0-9a-f]{24}$/i.test(id);
}

// ==================== 数学计算工具 ====================

/**
 * 计算两点之间的距离（使用Haversine公式）
 * 适用于计算自提点与当前位置的距离
 * @param lat1 - 点1纬度
 * @param lon1 - 点1经度
 * @param lat2 - 点2纬度
 * @param lon2 - 点2经度
 * @returns 距离（公里）
 */
export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // 地球半径（公里）
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

/**
 * 计算折扣后价格
 * @param originalPrice - 原价（元）
 * @param discountRate - 折扣率（0-1之间，如0.85表示85折）
 * @returns 折扣后价格（元）
 */
export function calculateDiscountPrice(originalPrice: number, discountRate: number): number {
  return Number((originalPrice * discountRate).toFixed(2));
}

/**
 * 计算满减后价格
 * @param orderAmount - 订单金额（元）
 * @param threshold - 满足条件金额（元）
 * @param reduction - 减免金额（元）
 * @returns 减免后金额（元）
 */
export function calculateReductionPrice(
  orderAmount: number,
  threshold: number,
  reduction: number,
): number {
  if (orderAmount >= threshold) {
    return Number(Math.max(0, orderAmount - reduction).toFixed(2));
  }
  return orderAmount;
}

// ==================== 字符串工具 ====================

/**
 * 生成指定长度的随机Nonce字符串
 * 用于微信支付等接口
 * @param length - 长度（默认32）
 * @returns 随机字符串
 */
export function generateNonceStr(length: number = 32): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  return generateRandomCode(length, chars);
}

/**
 * 对象转XML字符串
 * 用于微信支付V2接口
 * @param obj - 普通对象
 * @returns XML字符串
 */
export function objectToXml(obj: Record<string, unknown>): string {
  let xml = '<xml>';
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined && value !== null) {
      xml += `<${key}><![CDATA[${value}]]></${key}>`;
    }
  }
  xml += '</xml>';
  return xml;
}

/**
 * XML字符串转对象（简化版）
 * 用于解析微信支付回调
 * @param xml - XML字符串
 * @returns 解析后的对象
 */
export function xmlToObject(xml: string): Record<string, string> {
  const result: Record<string, string> = {};
  const regex = /<(\w+)>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?<\/\w+>/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(xml)) !== null) {
    result[match[1]] = match[2];
  }
  return result;
}

/**
 * 对象按键排序后序列化为查询字符串
 * 用于微信支付签名
 * @param params - 参数对象
 * @returns 排序后的查询字符串
 */
export function buildSortedQueryString(params: Record<string, unknown>): string {
  return Object.keys(params)
    .sort()
    .filter((key) => params[key] !== undefined && params[key] !== '' && key !== 'sign')
    .map((key) => `${key}=${params[key]}`)
    .join('&');
}

/**
 * 生成MD5签名
 * @param content - 待签名内容
 * @returns MD5哈希值
 */
export function md5Sign(content: string): string {
  return crypto.createHash('md5').update(content).digest('hex').toUpperCase();
}

/**
 * 生成SHA256 with RSA签名
 * 用于微信支付V3
 * @param content - 待签名内容
 * @param privateKey - 商户私钥
 * @returns Base64编码的签名
 */
export function sha256WithRsaSign(content: string, privateKey: string): string {
  return crypto.createSign('RSA-SHA256').update(content).sign(privateKey, 'base64');
}

/**
 * 验证SHA256 with RSA签名
 * @param content - 原始内容
 * @param signature - 签名值
 * @param publicKey - 公钥
 * @returns 是否验证通过
 */
export function verifySha256WithRsa(
  content: string,
  signature: string,
  publicKey: string,
): boolean {
  return crypto.createVerify('RSA-SHA256').update(content).verify(publicKey, signature, 'base64');
}

// ==================== 日志工具 ====================

/**
 * 安全的JSON序列化（处理BigInt和循环引用）
 * @param obj - 任意对象
 * @returns JSON字符串
 */
export function safeJsonStringify(obj: unknown): string {
  try {
    return JSON.stringify(obj, (_key, value) => {
      if (typeof value === 'bigint') {
        return value.toString();
      }
      if (value instanceof Error) {
        return { message: value.message, stack: value.stack, name: value.name };
      }
      return value;
    });
  } catch {
    return '[Unable to stringify]';
  }
}
