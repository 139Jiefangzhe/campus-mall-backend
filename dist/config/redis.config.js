"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRedisOptions = getRedisOptions;
exports.getRedisCacheConfig = getRedisCacheConfig;
exports.getRedisSessionConfig = getRedisSessionConfig;
exports.getRedisJobQueueConfig = getRedisJobQueueConfig;
exports.getRedisUrl = getRedisUrl;
exports.testRedisConnection = testRedisConnection;
const core_1 = require("@vendure/core");
function getRedisEnvConfig() {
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
function getRedisOptions() {
    const env = getRedisEnvConfig();
    const options = {
        host: env.host,
        port: env.port,
        db: env.db,
        maxRetriesPerRequest: env.maxRetriesPerRequest,
        connectTimeout: env.connectTimeout,
        enableOfflineQueue: env.enableOfflineQueue,
        keyPrefix: env.keyPrefix,
        retryStrategy(times) {
            const delay = Math.min(times * 50, 2000);
            core_1.Logger.warn(`Redis连接断开，第${times}次重连，延迟${delay}ms`);
            return delay;
        },
        showFriendlyErrorStack: process.env.NODE_ENV !== 'production',
    };
    if (env.password) {
        options.password = env.password;
    }
    return options;
}
function getRedisCacheConfig() {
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
function getRedisSessionConfig() {
    const env = getRedisEnvConfig();
    return {
        store: 'redis',
        redisOptions: {
            host: env.host,
            port: env.port,
            password: env.password || undefined,
            db: env.db,
            keyPrefix: `${env.keyPrefix}session:`,
        },
        ttl: 86400,
    };
}
function getRedisJobQueueConfig() {
    const env = getRedisEnvConfig();
    return {
        store: 'redis',
        redisOptions: {
            host: env.host,
            port: env.port,
            password: env.password || undefined,
            db: env.db,
            keyPrefix: `${env.keyPrefix}jobqueue:`,
            connectTimeout: env.connectTimeout,
            maxRetriesPerRequest: env.maxRetriesPerRequest,
        },
        queuePrefix: `${env.keyPrefix}queue`,
    };
}
function getRedisUrl() {
    const env = getRedisEnvConfig();
    const auth = env.password ? '****@' : '';
    return `redis://${auth}${env.host}:${env.port}/${env.db}`;
}
async function testRedisConnection() {
    const startTime = Date.now();
    try {
        const Redis = require('ioredis');
        const redis = new Redis(getRedisOptions());
        await redis.set('health:check', 'ok', 'EX', 5);
        await redis.get('health:check');
        await redis.del('health:check');
        redis.disconnect();
        return {
            connected: true,
            responseTime: Date.now() - startTime,
        };
    }
    catch (error) {
        core_1.Logger.error(`Redis连接测试失败: ${error.message}`, error.stack);
        return {
            connected: false,
            responseTime: Date.now() - startTime,
        };
    }
}
//# sourceMappingURL=redis.config.js.map