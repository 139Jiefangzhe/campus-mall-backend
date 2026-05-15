"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.vendureConfig = void 0;
exports.getRuntimeVendureConfig = getRuntimeVendureConfig;
exports.initializeServices = initializeServices;
exports.getConfigSummary = getConfigSummary;
const core_1 = require("@vendure/core");
const admin_ui_plugin_1 = require("@vendure/admin-ui-plugin");
const asset_server_plugin_1 = require("@vendure/asset-server-plugin");
const email_plugin_1 = require("@vendure/email-plugin");
const email_plugin_2 = require("@vendure/email-plugin");
const database_config_1 = require("./database.config");
const minio_config_1 = require("./minio.config");
const NODE_ENV = process.env.NODE_ENV || 'development';
const isDevelopment = NODE_ENV === 'development';
const isProduction = NODE_ENV === 'production';
const API_PORT = parseInt(process.env.API_PORT || '3000', 10);
const ADMIN_API_PORT = parseInt(process.env.ADMIN_API_PORT || '3001', 10);
const SHOP_API_PORT = parseInt(process.env.SHOP_API_PORT || '3000', 10);
const COOKIE_SECRET = process.env.COOKIE_SECRET || 'campus_mall_cookie_secret_change_me';
const SUPERADMIN_USERNAME = process.env.SUPERADMIN_USERNAME || 'admin';
const SUPERADMIN_PASSWORD = process.env.SUPERADMIN_PASSWORD || 'admin123';
const INTROSPECTION_ENABLED = process.env.INTROSPECTION_ENABLED === 'true' || isDevelopment;
const CORS_ORIGIN = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',')
    : isDevelopment
        ? true
        : [];
const ADMIN_UI_PATH = process.env.ADMIN_UI_PATH || './admin-ui';
const ASSET_UPLOAD_DIR = process.env.ASSET_UPLOAD_DIR || './static/assets';
const ASSET_PREFIX = process.env.ASSET_PREFIX || '/assets/';
const customEntities = [];
exports.vendureConfig = {
    authOptions: {
        cookieOptions: {
            secret: COOKIE_SECRET,
        },
        tokenMethod: 'bearer',
        sessionDuration: '24h',
        requireVerification: false,
        superadminCredentials: {
            identifier: SUPERADMIN_USERNAME,
            password: SUPERADMIN_PASSWORD,
        },
    },
    apiOptions: {
        port: API_PORT,
        shopApiPath: 'shop-api',
        adminApiPath: 'admin-api',
        cors: {
            origin: CORS_ORIGIN,
            credentials: true,
            methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
            allowedHeaders: ['Content-Type', 'Authorization', 'x-vendure-token'],
        },
        middleware: [],
        introspection: INTROSPECTION_ENABLED,
    },
    dbConnectionOptions: {
        ...(0, database_config_1.getDatabaseConfig)(),
        entities: customEntities,
        logging: isDevelopment ? ['query', 'error'] : ['error'],
        synchronize: true,
        migrationsRun: isProduction,
    },
    paymentOptions: {
        paymentMethodHandlers: [],
        process: [core_1.defaultPaymentProcess],
        refundProcess: [core_1.defaultRefundProcess],
    },
    shippingOptions: {
        shippingCalculators: [],
        fulfillmentHandlers: [core_1.manualFulfillmentHandler],
    },
    orderOptions: {
        process: [core_1.defaultOrderProcess],
    },
    customFields: {
        Product: [
            {
                name: 'isNew',
                type: 'boolean',
                label: [{ languageCode: core_1.LanguageCode.zh_Hans, value: '新品标记' }],
                description: [{ languageCode: core_1.LanguageCode.zh_Hans, value: '标记商品是否为新品' }],
                defaultValue: false,
                nullable: true,
            },
            {
                name: 'tags',
                type: 'string',
                list: true,
                label: [{ languageCode: core_1.LanguageCode.zh_Hans, value: '商品标签' }],
                description: [{ languageCode: core_1.LanguageCode.zh_Hans, value: '标签数组：包邮、热销、特价、好评、满减' }],
                nullable: true,
            },
            {
                name: 'deliveryTypes',
                type: 'string',
                list: true,
                label: [{ languageCode: core_1.LanguageCode.zh_Hans, value: '支持的配送方式' }],
                description: [
                    { languageCode: core_1.LanguageCode.zh_Hans, value: 'logistics:物流快递, pickup:到校自提, home_delivery:送货上门' },
                ],
                defaultValue: ['logistics'],
                nullable: true,
            },
            {
                name: 'weeklySales',
                type: 'int',
                label: [{ languageCode: core_1.LanguageCode.zh_Hans, value: '周销量' }],
                description: [{ languageCode: core_1.LanguageCode.zh_Hans, value: '最近7天销量统计' }],
                defaultValue: 0,
                nullable: true,
            },
            {
                name: 'originalPrice',
                type: 'int',
                label: [{ languageCode: core_1.LanguageCode.zh_Hans, value: '原价' }],
                description: [{ languageCode: core_1.LanguageCode.zh_Hans, value: '商品划线价（单位：分）' }],
                defaultValue: 0,
                nullable: true,
            },
        ],
        Order: [
            {
                name: 'studentId',
                type: 'string',
                label: [{ languageCode: core_1.LanguageCode.zh_Hans, value: '关联学生ID' }],
                nullable: true,
            },
            {
                name: 'pickupPointId',
                type: 'string',
                label: [{ languageCode: core_1.LanguageCode.zh_Hans, value: '自提点ID' }],
                nullable: true,
            },
            {
                name: 'pickupCode',
                type: 'string',
                label: [{ languageCode: core_1.LanguageCode.zh_Hans, value: '自提码' }],
                nullable: true,
            },
            {
                name: 'deliveryType',
                type: 'string',
                label: [{ languageCode: core_1.LanguageCode.zh_Hans, value: '配送方式' }],
                defaultValue: 'logistics',
                nullable: true,
            },
            {
                name: 'deliveryTimeSlot',
                type: 'string',
                label: [{ languageCode: core_1.LanguageCode.zh_Hans, value: '配送时间段' }],
                nullable: true,
            },
        ],
    },
    plugins: [
        admin_ui_plugin_1.AdminUiPlugin.init({
            route: 'admin',
            port: ADMIN_API_PORT,
            adminUiConfig: {
                brand: '校园商城',
                hideVendureBranding: false,
                defaultLanguage: core_1.LanguageCode.zh_Hans,
                availableLanguages: [core_1.LanguageCode.zh_Hans, core_1.LanguageCode.en],
            },
        }),
        asset_server_plugin_1.AssetServerPlugin.init({
            route: 'assets',
            assetUploadDir: ASSET_UPLOAD_DIR,
            storageStrategyFactory: undefined,
            previewStrategy: undefined,
            namingStrategy: undefined,
        }),
        email_plugin_1.EmailPlugin.init({
            ...(isDevelopment
                ? {
                    transport: {
                        type: 'file',
                        raw: false,
                        outputPath: './static/emails',
                    },
                }
                : {
                    transport: {
                        type: 'smtp',
                        host: process.env.SMTP_HOST || '',
                        port: parseInt(process.env.SMTP_PORT || '587', 10),
                        auth: {
                            user: process.env.SMTP_USER || '',
                            pass: process.env.SMTP_PASS || '',
                        },
                        secure: process.env.SMTP_SECURE === 'true',
                    },
                }),
            handlers: email_plugin_2.defaultEmailHandlers,
            templatePath: './static/email/templates',
            globalTemplateVars: {
                fromAddress: process.env.EMAIL_FROM || 'noreply@campus-mall.com',
                storefrontUrl: process.env.STOREFRONT_URL || 'http://localhost:3000',
            },
        }),
        core_1.DefaultSearchPlugin.init({
            indexStockStatus: true,
        }),
        core_1.DefaultJobQueuePlugin.init({}),
    ],
    logger: undefined,
    defaultLanguageCode: core_1.LanguageCode.zh_Hans,
};
function getRuntimeVendureConfig() {
    const config = exports.vendureConfig;
    if (isProduction) {
        config.dbConnectionOptions = {
            ...config.dbConnectionOptions,
            synchronize: true,
            logging: ['error'],
        };
    }
    if (!process.env.SUPERADMIN_USERNAME && isProduction) {
        core_1.Logger.warn('未设置超级管理员用户名，使用默认配置，生产环境请务必修改！');
    }
    return config;
}
async function initializeServices() {
    core_1.Logger.info('正在初始化校园商城外部服务...');
    try {
        if (process.env.MINIO_ENDPOINT) {
            await (0, minio_config_1.ensureBucketExists)();
            core_1.Logger.info('MinIO存储桶检查完成');
        }
    }
    catch (error) {
        core_1.Logger.error(`MinIO服务初始化失败: ${error.message}，文件上传功能可能不可用`);
    }
}
function getConfigSummary() {
    return {
        环境: NODE_ENV,
        API端口: String(API_PORT),
        Admin端口: String(ADMIN_API_PORT),
        数据库: process.env.DB_HOST || 'localhost',
        Redis: process.env.REDIS_HOST || '未配置',
        MinIO: process.env.MINIO_ENDPOINT || '未配置',
        Introspection: INTROSPECTION_ENABLED ? '已启用' : '已禁用',
    };
}
//# sourceMappingURL=vendure-config.js.map