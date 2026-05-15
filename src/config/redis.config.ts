/**
 * ============================================================================
 * 模块名: Redis配置
 * 作者: Campus Mall Team
 * 创建日期: 2024-01-15
 * 描述: Redis连接配置，支持Session存储、缓存、JobQueue和分布式锁
 * ============================================================================
 */

import { RedisOptions } from 'ioredis';
import { Logger } from '@vendure/core';

/**
 * Redis环境变量配置接口
 */
interface RedisEnvConfig {
  /** Redis主机地址 */
  host: string;
  /** Redis端口 */
  port: number;
  /** Redis密码（可选） */
  password: string;
  /** Redis数据库编号（0-15） */
  db: number;
  /** 连接重试次数 */
  maxRetriesPerRequest: number;
  /** 连接超时时间（毫秒） */
  connectTimeout: number;
  /** 是否启用离线队列 */
  enableOfflineQueue: boolean;
  /** 键前缀 */
  keyPrefix: string;
}

/**
 * 从环境变量读取Redis配置
 * @returns Redis环境变量配置
 */
function getRedisEnvConfig(): RedisEnvConfig {
  return {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || '',
    db: parseInt(process.env.REDIS_DB || '0', 10),
    maxRetriesPerRequest: parseInt(process.env.REDIS_MAX_RETRIES || '3', 10),
    connectTimeout: parseInt(process.env.REDIS_CONNECT_TIMEOUT || '10000', 10),
    enableOfflineQueue: true,
    keyPrefix: process.env.REDIS_KEY_PREFIX || 'campus_mall:',
  };
}

/**
 * 构建ioredis连接选项
 * @returns Redis连接选项
 */
export function getRedisOptions(): RedisOptions {
  const env = getRedisEnvConfig();

  const options: RedisOptions = {
    host: env.host,
    port: env.port,
    db: env.db,
    maxRetriesPerRequest: env.maxRetriesPerRequest,
    connectTimeout: env.connectTimeout,
    enableOfflineQueue: env.enableOfflineQueue,
    keyPrefix: env.keyPrefix,
    // 重连策略
    retryStrategy(times: number) {
      const delay = Math.min(times * 50, 2000);
      Logger.warn(`Redis连接断开，第${times}次重连，延迟${delay}ms`);
      return delay;
    },
    // 连接事件监听
    showFriendlyErrorStack: process.env.NODE_ENV !== 'production',
  };

  // 如果配置了密码则添加
  if (env.password) {
    options.password = env.password;
  }

  return options;
}

/**
 * 获取Redis缓存插件配置
 * 用于Vendure RedisCachePlugin
 * @returns Redis缓存配置
 */
export function getRedisCacheConfig() {
  const env = getRedisEnvConfig();
  return {
    namespace: 'campus-mall-cache',
    redisOptions: {
      host: env.host,
      port: env.port,
      password: env.password || undefined,
      db: env.db,
      connectTimeout: env.connectTimeout,
      maxRetriesPerRequest: env.maxRetriesPerRequest,
    },
  };
}

/**
 * 获取RedisSession存储配置
 * 用于Vendure Session缓存
 * @returns Session存储配置
 */
export function getRedisSessionConfig() {
  const env = getRedisEnvConfig();
  return {
    store: 'redis' as const,
    redisOptions: {
      host: env.host,
      port: env.port,
      password: env.password || undefined,
      db: env.db,
      keyPrefix: `${env.keyPrefix}session:`,
    },
    // Session有效期（秒）- 24小时
    ttl: 86400,
  };
}

/**
 * 获取JobQueue Redis配置
 * 用于Vendure JobQueue插件
 * @returns JobQueue Redis配置
 */
export function getRedisJobQueueConfig() {
  const env = getRedisEnvConfig();
  return {
    store: 'redis' as const,
    redisOptions: {
      host: env.host,
      port: env.port,
      password: env.password || undefined,
      db: env.db,
      keyPrefix: `${env.keyPrefix}jobqueue:`,
      connectTimeout: env.connectTimeout,
      maxRetriesPerRequest: env.maxRetriesPerRequest,
    },
    // 队列前缀
    queuePrefix: `${env.keyPrefix}queue`,
  };
}

/**
 * 构建Redis连接URL（用于日志）
 * @returns 脱敏后的Redis URL
 */
export function getRedisUrl(): string {
  const env = getRedisEnvConfig();
  const auth = env.password ? '****@' : '';
  return `redis://${auth}${env.host}:${env.port}/${env.db}`;
}

/**
 * 测试Redis连接（用于健康检查）
 * @returns 连接是否成功
 */
export async function testRedisConnection(): Promise<{
  connected: boolean;
  responseTime: number;
}> {
  const startTime = Date.now();
  try {
    const Redis = require('ioredis');
    const redis = new Redis(getRedisOptions());

    // 设置测试键
    await redis.set('health:check', 'ok', 'EX', 5);
    // 读取测试键
    await redis.get('health:check');
    // 删除测试键
    await redis.del('health:check');

    // 断开连接
    redis.disconnect();

    return {
      connected: true,
      responseTime: Date.now() - startTime,
    };
  } catch (error) {
    Logger.error(`Redis连接测试失败: ${(error as Error).message}`, (error as Error).stack);
    return {
      connected: false,
      responseTime: Date.now() - startTime,
    };
  }
}
