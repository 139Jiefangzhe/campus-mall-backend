"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDatabaseConfig = getDatabaseConfig;
exports.getDatabaseUrl = getDatabaseUrl;
exports.testDatabaseConnection = testDatabaseConnection;
const core_1 = require("@vendure/core");
function getDatabaseEnvConfig() {
    const config = {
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
    if (!config.password) {
        core_1.Logger.warn('数据库密码未设置，使用默认密码，生产环境请务必配置！');
    }
    return config;
}
function getDatabaseConfig() {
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
        extra: {
            max: env.maxConnections,
            min: env.minConnections,
            connectionTimeoutMillis: env.connectTimeout,
            idleTimeoutMillis: 30000,
            keepAlive: true,
        },
        ssl: env.ssl
            ? {
                rejectUnauthorized: false,
            }
            : false,
        entities: [],
        migrations: ['dist/migrations/*.js'],
        subscribers: ['dist/subscribers/*.js'],
        cli: {
            migrationsDir: 'src/migrations',
        },
    };
}
function getDatabaseUrl() {
    const env = getDatabaseEnvConfig();
    return `postgresql://${env.username}:****@${env.host}:${env.port}/${env.database}?schema=${env.schema}`;
}
async function testDatabaseConnection() {
    const startTime = Date.now();
    try {
        const { createConnection, getConnection } = require('typeorm');
        let connection;
        try {
            connection = getConnection();
        }
        catch {
            connection = await createConnection(getDatabaseConfig());
        }
        await connection.query('SELECT 1');
        return {
            connected: true,
            responseTime: Date.now() - startTime,
        };
    }
    catch (error) {
        core_1.Logger.error(`数据库连接测试失败: ${error.message}`, error.stack);
        return {
            connected: false,
            responseTime: Date.now() - startTime,
        };
    }
}
//# sourceMappingURL=database.config.js.map