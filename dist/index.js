"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
const dotenv_1 = require("dotenv");
(0, dotenv_1.config)({ path: process.env.ENV_FILE || '.env' });
const core_1 = require("@vendure/core");
const vendure_config_1 = require("./config/vendure-config");
const database_config_1 = require("./config/database.config");
const redis_config_1 = require("./config/redis.config");
const minio_config_1 = require("./config/minio.config");
const constants_1 = require("./common/constants");
const LOG_CONTEXT = 'CampusMall';
let cachedHealthResult = null;
let lastHealthCheckTime = 0;
const HEALTH_CACHE_TTL = 5000;
async function performHealthCheck() {
    const now = Date.now();
    if (cachedHealthResult && now - lastHealthCheckTime < HEALTH_CACHE_TTL) {
        return cachedHealthResult;
    }
    const result = {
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
    const dbCheck = await (0, database_config_1.testDatabaseConnection)();
    result.checks.database = {
        status: dbCheck.connected ? 'up' : 'down',
        responseTime: dbCheck.responseTime,
    };
    if (process.env.REDIS_HOST) {
        const redisCheck = await (0, redis_config_1.testRedisConnection)();
        result.checks.redis = {
            status: redisCheck.connected ? 'up' : 'down',
            responseTime: redisCheck.responseTime,
        };
    }
    if (process.env.MINIO_ENDPOINT) {
        const minioCheck = await (0, minio_config_1.testMinioConnection)();
        result.checks.minio = {
            status: minioCheck.connected ? 'up' : 'down',
            responseTime: minioCheck.responseTime,
        };
    }
    const checkValues = Object.values(result.checks).filter((c) => c && 'status' in c);
    const allUp = checkValues.every((c) => c.status === 'up');
    const someDown = checkValues.some((c) => c.status === 'down');
    if (allUp) {
        result.status = 'healthy';
    }
    else if (someDown) {
        result.status = checkValues.length > 1 ? 'degraded' : 'unhealthy';
    }
    else {
        result.status = 'healthy';
    }
    cachedHealthResult = result;
    lastHealthCheckTime = now;
    return result;
}
function registerHealthCheckEndpoint(app) {
    const httpServer = app.getHttpAdapter?.().getInstance?.();
    if (!httpServer?.get) {
        core_1.Logger.warn('无法注册健康检查端点：未找到底层HTTP服务实例', LOG_CONTEXT);
        return;
    }
    httpServer.get(constants_1.HEALTH_CHECK_PATH, async (_req, res) => {
        try {
            const result = await performHealthCheck();
            const isHealthy = result.status === 'healthy';
            res.status(isHealthy ? 200 : 503).json({
                status: result.status,
                timestamp: new Date(result.timestamp).toISOString(),
                checks: result.checks,
            });
        }
        catch (error) {
            res.status(500).json({
                status: 'unhealthy',
                timestamp: new Date().toISOString(),
                error: error.message,
            });
        }
    });
    httpServer.get('/health/ready', (_req, res) => {
        res.status(200).json({
            status: 'ready',
            uptime: process.uptime(),
            timestamp: new Date().toISOString(),
        });
    });
    httpServer.get('/health/live', (_req, res) => {
        res.status(200).json({
            status: 'alive',
            pid: process.pid,
            timestamp: new Date().toISOString(),
        });
    });
    core_1.Logger.info(`健康检查端点已注册: ${constants_1.HEALTH_CHECK_PATH}`, LOG_CONTEXT);
}
async function bootstrapServer() {
    core_1.Logger.info('============================================', LOG_CONTEXT);
    core_1.Logger.info('  校园商城 (Campus Mall) 服务启动中...', LOG_CONTEXT);
    core_1.Logger.info(`  环境: ${process.env.NODE_ENV || 'development'}`, LOG_CONTEXT);
    core_1.Logger.info('============================================', LOG_CONTEXT);
    const configSummary = (0, vendure_config_1.getConfigSummary)();
    for (const [key, value] of Object.entries(configSummary)) {
        core_1.Logger.info(`  ${key}: ${value}`, LOG_CONTEXT);
    }
    try {
        await (0, vendure_config_1.initializeServices)();
        const app = await (0, core_1.bootstrap)(vendure_config_1.vendureConfig, {
            nestApplicationOptions: {
                abortOnError: false,
                forceConsole: true,
            },
        });
        registerHealthCheckEndpoint(app);
        core_1.Logger.info('============================================', LOG_CONTEXT);
        core_1.Logger.info('  校园商城服务启动成功！', LOG_CONTEXT);
        core_1.Logger.info(`  API地址: http://localhost:${vendure_config_1.vendureConfig.apiOptions?.port}`, LOG_CONTEXT);
        core_1.Logger.info(`  Admin UI: http://localhost:${vendure_config_1.vendureConfig.apiOptions?.port}/admin`, LOG_CONTEXT);
        core_1.Logger.info(`  Health Check: http://localhost:${vendure_config_1.vendureConfig.apiOptions?.port}${constants_1.HEALTH_CHECK_PATH}`, LOG_CONTEXT);
        core_1.Logger.info('============================================', LOG_CONTEXT);
    }
    catch (error) {
        console.error('[CampusMall] 服务启动失败', error);
        core_1.Logger.error(`服务启动失败: ${error.message}`, LOG_CONTEXT);
        setTimeout(() => {
            process.exit(1);
        }, 1000);
    }
}
async function gracefulShutdown(signal) {
    core_1.Logger.info(`收到 ${signal} 信号，正在优雅关闭服务...`, LOG_CONTEXT);
    const shutdownTimeout = setTimeout(() => {
        core_1.Logger.error('关闭超时，强制退出', LOG_CONTEXT);
        process.exit(1);
    }, 30000);
    try {
        core_1.Logger.info('服务已安全关闭', LOG_CONTEXT);
        clearTimeout(shutdownTimeout);
        process.exit(0);
    }
    catch (error) {
        core_1.Logger.error(`关闭出错: ${error.message}`, LOG_CONTEXT);
        clearTimeout(shutdownTimeout);
        process.exit(1);
    }
}
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('uncaughtException', (error) => {
    console.error('[CampusMall] 未捕获的异常', error);
    core_1.Logger.error(`未捕获的异常: ${error.message}`, LOG_CONTEXT);
    setTimeout(() => process.exit(1), 1000);
});
process.on('unhandledRejection', (reason, promise) => {
    console.error('[CampusMall] 未处理的Promise拒绝', reason, promise);
    core_1.Logger.error(`未处理的Promise拒绝: ${reason}`, LOG_CONTEXT);
});
bootstrapServer();
//# sourceMappingURL=index.js.map