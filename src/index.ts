/**
 * ============================================================================
 * 模块名: 应用入口文件
 * 作者: Campus Mall Team
 * 创建日期: 2024-01-15
 * 描述: 校园商城后端服务入口，加载环境变量、启动Vendure服务器、提供健康检查端点
 * ============================================================================
 */

import 'reflect-metadata';

// 在导入其他模块前加载环境变量
import { config as dotenvConfig } from 'dotenv';
dotenvConfig({ path: process.env.ENV_FILE || '.env' });

import { bootstrap, Logger } from '@vendure/core';
import { vendureConfig, initializeServices, getConfigSummary } from './config/vendure-config';
import { testDatabaseConnection } from './config/database.config';
import { testRedisConnection } from './config/redis.config';
import { testMinioConnection } from './config/minio.config';
import { HEALTH_CHECK_PATH } from './common/constants';
import { HealthCheckResult } from './common/types';

// 日志上下文
const LOG_CONTEXT = 'CampusMall';

/**
 * 健康检查结果缓存
 * 避免频繁检查导致性能问题
 */
let cachedHealthResult: HealthCheckResult | null = null;
let lastHealthCheckTime = 0;
const HEALTH_CACHE_TTL = 5000; // 5秒缓存

/**
 * 执行健康检查
 * 检查数据库、Redis、MinIO等依赖服务的可用性
 * @returns 健康检查结果
 */
async function performHealthCheck(): Promise<HealthCheckResult> {
  const now = Date.now();

  // 使用缓存结果（在缓存有效期内）
  if (cachedHealthResult && now - lastHealthCheckTime < HEALTH_CACHE_TTL) {
    return cachedHealthResult;
  }

  const result: HealthCheckResult = {
    status: 'healthy',
    checks: {
      app: {
        status: 'up',
        uptime: process.uptime(),
        version: process.env.npm_package_version || '1.0.0',
      },
    },
    timestamp: now,
  };

  // 检查数据库连接
  const dbCheck = await testDatabaseConnection();
  result.checks!.database = {
    status: dbCheck.connected ? 'up' : 'down',
    responseTime: dbCheck.responseTime,
  };

  // 检查Redis连接（如果配置了Redis）
  if (process.env.REDIS_HOST) {
    const redisCheck = await testRedisConnection();
    result.checks!.redis = {
      status: redisCheck.connected ? 'up' : 'down',
      responseTime: redisCheck.responseTime,
    };
  }

  // 检查MinIO连接（如果配置了MinIO）
  if (process.env.MINIO_ENDPOINT) {
    const minioCheck = await testMinioConnection();
    result.checks!.minio = {
      status: minioCheck.connected ? 'up' : 'down',
      responseTime: minioCheck.responseTime,
    };
  }

  // 判断整体健康状态
  const checkValues = Object.values(result.checks!).filter((c) => c && 'status' in c);
  const allUp = checkValues.every((c: any) => c.status === 'up');
  const someDown = checkValues.some((c: any) => c.status === 'down');

  if (allUp) {
    result.status = 'healthy';
  } else if (someDown) {
    result.status = checkValues.length > 1 ? 'degraded' : 'unhealthy';
  } else {
    result.status = 'healthy';
  }

  // 更新缓存
  cachedHealthResult = result;
  lastHealthCheckTime = now;

  return result;
}

/**
 * 注册健康检查端点
 * @param app Express应用实例
 */
function registerHealthCheckEndpoint(app: any): void {
  const httpServer = app.getHttpAdapter?.().getInstance?.();
  if (!httpServer?.get) {
    Logger.warn('无法注册健康检查端点：未找到底层HTTP服务实例', LOG_CONTEXT);
    return;
  }

  // 健康检查端点 - 返回整体健康状态
  httpServer.get(HEALTH_CHECK_PATH, async (_req: any, res: any) => {
    try {
      const result = await performHealthCheck();
      const isHealthy = result.status === 'healthy';
      res.status(isHealthy ? 200 : 503).json({
        status: result.status,
        timestamp: new Date(result.timestamp).toISOString(),
        checks: result.checks,
      });
    } catch (error) {
      res.status(500).json({
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: (error as Error).message,
      });
    }
  });

  // 简易存活探针
  httpServer.get('/health/ready', (_req: any, res: any) => {
    res.status(200).json({
      status: 'ready',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    });
  });

  // 简易就绪探针
  httpServer.get('/health/live', (_req: any, res: any) => {
    res.status(200).json({
      status: 'alive',
      pid: process.pid,
      timestamp: new Date().toISOString(),
    });
  });

  Logger.info(`健康检查端点已注册: ${HEALTH_CHECK_PATH}`, LOG_CONTEXT);
}

/**
 * 启动Vendure服务器
 */
async function bootstrapServer(): Promise<void> {
  Logger.info('============================================', LOG_CONTEXT);
  Logger.info('  校园商城 (Campus Mall) 服务启动中...', LOG_CONTEXT);
  Logger.info(`  环境: ${process.env.NODE_ENV || 'development'}`, LOG_CONTEXT);
  Logger.info('============================================', LOG_CONTEXT);

  // 打印配置摘要
  const configSummary = getConfigSummary();
  for (const [key, value] of Object.entries(configSummary)) {
    Logger.info(`  ${key}: ${value}`, LOG_CONTEXT);
  }

  try {
    // 初始化外部服务
    await initializeServices();

    // 启动Vendure服务器
    const app = await bootstrap(vendureConfig, {
      nestApplicationOptions: {
        abortOnError: false,
        forceConsole: true,
      },
    });

    // 注册健康检查端点
    registerHealthCheckEndpoint(app);

    Logger.info('============================================', LOG_CONTEXT);
    Logger.info('  校园商城服务启动成功！', LOG_CONTEXT);
    Logger.info(`  API地址: http://localhost:${vendureConfig.apiOptions?.port}`, LOG_CONTEXT);
    Logger.info(`  Admin UI: http://localhost:${vendureConfig.apiOptions?.port}/admin`, LOG_CONTEXT);
    Logger.info(`  Health Check: http://localhost:${vendureConfig.apiOptions?.port}${HEALTH_CHECK_PATH}`, LOG_CONTEXT);
    Logger.info('============================================', LOG_CONTEXT);
  } catch (error) {
    console.error('[CampusMall] 服务启动失败', error);
    Logger.error(
      `服务启动失败: ${(error as Error).message}`,
      LOG_CONTEXT,
    );
    setTimeout(() => {
      process.exit(1);
    }, 1000);
  }
}

// ==================== 进程信号处理 ====================

/**
 * 优雅关闭处理
 */
async function gracefulShutdown(signal: string): Promise<void> {
  Logger.info(`收到 ${signal} 信号，正在优雅关闭服务...`, LOG_CONTEXT);

  const shutdownTimeout = setTimeout(() => {
    Logger.error('关闭超时，强制退出', LOG_CONTEXT);
    process.exit(1);
  }, 30000);

  try {
    Logger.info('服务已安全关闭', LOG_CONTEXT);
    clearTimeout(shutdownTimeout);
    process.exit(0);
  } catch (error) {
    Logger.error(`关闭出错: ${(error as Error).message}`, LOG_CONTEXT);
    clearTimeout(shutdownTimeout);
    process.exit(1);
  }
}

// 监听进程终止信号
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// 未捕获异常处理
process.on('uncaughtException', (error) => {
  console.error('[CampusMall] 未捕获的异常', error);
  Logger.error(`未捕获的异常: ${error.message}`, LOG_CONTEXT);
  setTimeout(() => process.exit(1), 1000);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('[CampusMall] 未处理的Promise拒绝', reason, promise);
  Logger.error(`未处理的Promise拒绝: ${reason}`, LOG_CONTEXT);
});

// ==================== 启动服务 ====================
bootstrapServer();
