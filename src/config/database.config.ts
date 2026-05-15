/**
 * ============================================================================
 * 模块名: 数据库配置
 * 作者: Campus Mall Team
 * 创建日期: 2024-01-15
 * 描述: PostgreSQL数据库连接配置，使用TypeORM管理数据库连接和迁移
 * ============================================================================
 */

import { ConnectionOptions } from 'typeorm';
import { Logger } from '@vendure/core';

/**
 * 数据库环境变量配置接口
 */
interface DatabaseEnvConfig {
  /** 数据库主机地址 */
  host: string;
  /** 数据库端口 */
  port: number;
  /** 数据库名称 */
  database: string;
  /** 数据库用户名 */
  username: string;
  /** 数据库密码 */
  password: string;
  /** 数据库Schema */
  schema: string;
  /** 是否同步（开发环境true，生产环境false） */
  synchronize: boolean;
  /** 是否启用日志 */
  logging: boolean;
  /** 连接池最大连接数 */
  maxConnections: number;
  /** 连接池最小连接数 */
  minConnections: number;
  /** 连接超时时间（毫秒） */
  connectTimeout: number;
  /** 是否启用SSL */
  ssl: boolean;
}

/**
 * 从环境变量读取数据库配置
 * @returns 数据库环境变量配置
 */
function getDatabaseEnvConfig(): DatabaseEnvConfig {
  const config: DatabaseEnvConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    database: process.env.DB_NAME || 'campus_mall',
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    schema: process.env.DB_SCHEMA || 'public',
    synchronize: process.env.DB_SYNCHRONIZE === 'true',
    logging: process.env.DB_LOGGING === 'true',
    maxConnections: parseInt(process.env.DB_MAX_CONNECTIONS || '20', 10),
    minConnections: parseInt(process.env.DB_MIN_CONNECTIONS || '5', 10),
    connectTimeout: parseInt(process.env.DB_CONNECT_TIMEOUT || '60000', 10),
    ssl: process.env.DB_SSL === 'true',
  };

  // 验证必要配置
  if (!config.password) {
    Logger.warn('数据库密码未设置，使用默认密码，生产环境请务必配置！');
  }

  return config;
}

/**
 * 构建TypeORM连接配置
 * Vendure内部使用TypeORM管理数据库操作
 * @returns TypeORM连接选项
 */
export function getDatabaseConfig(): ConnectionOptions {
  const env = getDatabaseEnvConfig();

  return {
    type: 'postgres',
    host: env.host,
    port: env.port,
    database: env.database,
    username: env.username,
    password: env.password,
    schema: env.schema,
    synchronize: env.synchronize,
    logging: env.logging,
    // 连接池配置
    extra: {
      max: env.maxConnections,
      min: env.minConnections,
      connectionTimeoutMillis: env.connectTimeout,
      // 空闲连接超时（毫秒）
      idleTimeoutMillis: 30000,
      // 连接存活检查间隔
      keepAlive: true,
    },
    // SSL配置（生产环境建议启用）
    ssl: env.ssl
      ? {
          rejectUnauthorized: false,
        }
      : false,
    // 实体和迁移路径
    entities: [],
    migrations: ['dist/migrations/*.js'],
    subscribers: ['dist/subscribers/*.js'],
    cli: {
      migrationsDir: 'src/migrations',
    },
  } as ConnectionOptions;
}

/**
 * 获取数据库连接URL（用于日志和诊断）
 * @returns 脱敏后的连接URL
 */
export function getDatabaseUrl(): string {
  const env = getDatabaseEnvConfig();
  return `postgresql://${env.username}:****@${env.host}:${env.port}/${env.database}?schema=${env.schema}`;
}

/**
 * 测试数据库连接（用于健康检查）
 * @returns 连接是否成功
 */
export async function testDatabaseConnection(): Promise<{
  connected: boolean;
  responseTime: number;
}> {
  const startTime = Date.now();
  try {
    // 动态导入TypeORM以避免循环依赖
    const { createConnection, getConnection } = require('typeorm');

    let connection;
    try {
      connection = getConnection();
    } catch {
      // 没有现有连接，创建新连接
      connection = await createConnection(getDatabaseConfig());
    }

    // 执行简单查询测试
    await connection.query('SELECT 1');

    return {
      connected: true,
      responseTime: Date.now() - startTime,
    };
  } catch (error) {
    Logger.error(`数据库连接测试失败: ${(error as Error).message}`, (error as Error).stack);
    return {
      connected: false,
      responseTime: Date.now() - startTime,
    };
  }
}
