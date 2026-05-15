/**
 * ============================================================================
 * 模块名: Vendure主配置
 * 作者: Campus Mall Team
 * 创建日期: 2024-01-15
 * 描述: Vendure电商框架核心配置文件，整合数据库、Redis、MinIO、微信等所有配置
 * ============================================================================
 */

import {
  VendureConfig,
  DefaultJobQueuePlugin,
  DefaultSearchPlugin,
  defaultShippingCalculator,
  manualFulfillmentHandler,
  defaultOrderProcess,
  defaultPaymentProcess,
  defaultRefundProcess,
  mergeConfig,
  RuntimeVendureConfig,
  Logger,
  LanguageCode,
} from '@vendure/core';
import { AdminUiPlugin } from '@vendure/admin-ui-plugin';
import { AssetServerPlugin } from '@vendure/asset-server-plugin';
import { EmailPlugin } from '@vendure/email-plugin';
import { defaultEmailHandlers } from '@vendure/email-plugin';
import { getDatabaseConfig } from './database.config';
import {
  getRedisOptions,
  getRedisSessionConfig,
} from './redis.config';
import { getMinioClient, ensureBucketExists } from './minio.config';

// ==================== 环境变量读取 ====================

/** 当前环境 */
const NODE_ENV = process.env.NODE_ENV || 'development';
const isDevelopment = NODE_ENV === 'development';
const isProduction = NODE_ENV === 'production';

/** API服务端口 */
const API_PORT = parseInt(process.env.API_PORT || '3000', 10);

/** Admin API 端口 */
const ADMIN_API_PORT = parseInt(process.env.ADMIN_API_PORT || '3001', 10);

/** Shop API 端口（与API端口共用） */
const SHOP_API_PORT = parseInt(process.env.SHOP_API_PORT || '3000', 10);

/** Cookie加密密钥 */
const COOKIE_SECRET = process.env.COOKIE_SECRET || 'campus_mall_cookie_secret_change_me';

/** 超级管理员账号 */
const SUPERADMIN_USERNAME = process.env.SUPERADMIN_USERNAME || 'admin';

/** 超级管理员密码 */
const SUPERADMIN_PASSWORD = process.env.SUPERADMIN_PASSWORD || 'admin123';

/** 是否启用GraphQL Introspection */
const INTROSPECTION_ENABLED = process.env.INTROSPECTION_ENABLED === 'true' || isDevelopment;

/** 允许跨域的源 */
const CORS_ORIGIN = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',')
  : isDevelopment
    ? true
    : [];

/** Admin UI 路径 */
const ADMIN_UI_PATH = process.env.ADMIN_UI_PATH || './admin-ui';

/** 静态资源目录 */
const ASSET_UPLOAD_DIR = process.env.ASSET_UPLOAD_DIR || './static/assets';

/** 静态资源访问路径前缀 */
const ASSET_PREFIX = process.env.ASSET_PREFIX || '/assets/';

// ==================== 自定义实体注册 ====================

/**
 * 自定义实体列表
 * 在此注册所有TypeORM实体，Vendure会自动管理这些实体的数据库迁移
 */
const customEntities: Array<new (...args: any[]) => any> = [
  // M4: 学生管理实体（后续由student-plugin提供）
  // M5: 自提点实体（后续由pickup-point-plugin提供）
  // 优惠券实体
  // 积分实体
];

// ==================== Vendure主配置 ====================

/**
 * Vendure基础配置
 * 包含数据库连接、API端口、认证、权限等核心配置
 */
export const vendureConfig: VendureConfig = {
  // ===== 认证与安全配置 =====
  authOptions: {
    // Cookie加密配置
    cookieOptions: {
      secret: COOKIE_SECRET,
    },
    // 使用bearer token（微信小程序使用header传递token）
    tokenMethod: 'bearer',
    // 会话时长（24小时）
    sessionDuration: '24h',
    // 是否要求邮箱验证
    requireVerification: false,
    // 超级管理员凭证
    superadminCredentials: {
      identifier: SUPERADMIN_USERNAME,
      password: SUPERADMIN_PASSWORD,
    },
  },

  // ===== API配置 =====
  apiOptions: {
    // Vendure API 服务端口（Admin API 与 Shop API 共用）
    port: API_PORT,
    // 店铺API路径
    shopApiPath: 'shop-api',
    // 管理API路径
    adminApiPath: 'admin-api',
    // CORS配置
    cors: {
      origin: CORS_ORIGIN,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'x-vendure-token'],
    },
    // 中间件配置（用于健康检查等自定义端点）
    middleware: [],
    // GraphQL introspection配置
    introspection: INTROSPECTION_ENABLED,
  },

  // ===== 数据库配置 =====
  dbConnectionOptions: {
    ...getDatabaseConfig(),
    // 注册自定义实体
    entities: customEntities,
    logging: isDevelopment ? ['query', 'error'] : ['error'],
    synchronize: true, // 开发/生产均启用（无迁移文件时自动建表）
    migrationsRun: isProduction,
  } as any,

  // ===== 支付配置 =====
  paymentOptions: {
    paymentMethodHandlers: [],
    process: [defaultPaymentProcess],
    refundProcess: [defaultRefundProcess],
  },

  // ===== 配送配置 =====
  shippingOptions: {
    // 自定义shipping calculators（后续插件注册）
    shippingCalculators: [],
    // 基础部署先使用 Vendure 默认手动发货处理器；自定义配送插件迁移完成后再替换。
    fulfillmentHandlers: [manualFulfillmentHandler],
  },

  // ===== 订单流程配置 =====
  orderOptions: {
    // 订单流程状态机
    process: [defaultOrderProcess],
  },

  // ===== 自定义字段配置 =====
  customFields: {
    // 商品自定义字段扩展
    Product: [
      {
        name: 'isNew',
        type: 'boolean',
        label: [{ languageCode: LanguageCode.zh_Hans, value: '新品标记' }],
        description: [{ languageCode: LanguageCode.zh_Hans, value: '标记商品是否为新品' }],
        defaultValue: false,
        nullable: true,
      },
      {
        name: 'tags',
        type: 'string',
        list: true,
        label: [{ languageCode: LanguageCode.zh_Hans, value: '商品标签' }],
        description: [{ languageCode: LanguageCode.zh_Hans, value: '标签数组：包邮、热销、特价、好评、满减' }],
        nullable: true,
      },
      {
        name: 'deliveryTypes',
        type: 'string',
        list: true,
        label: [{ languageCode: LanguageCode.zh_Hans, value: '支持的配送方式' }],
        description: [
          { languageCode: LanguageCode.zh_Hans, value: 'logistics:物流快递, pickup:到校自提, home_delivery:送货上门' },
        ],
        defaultValue: ['logistics'],
        nullable: true,
      },
      {
        name: 'weeklySales',
        type: 'int',
        label: [{ languageCode: LanguageCode.zh_Hans, value: '周销量' }],
        description: [{ languageCode: LanguageCode.zh_Hans, value: '最近7天销量统计' }],
        defaultValue: 0,
        nullable: true,
      },
      {
        name: 'originalPrice',
        type: 'int',
        label: [{ languageCode: LanguageCode.zh_Hans, value: '原价' }],
        description: [{ languageCode: LanguageCode.zh_Hans, value: '商品划线价（单位：分）' }],
        defaultValue: 0,
        nullable: true,
      },
    ],
    // 订单自定义字段扩展
    Order: [
      {
        name: 'studentId',
        type: 'string',
        label: [{ languageCode: LanguageCode.zh_Hans, value: '关联学生ID' }],
        nullable: true,
      },
      {
        name: 'pickupPointId',
        type: 'string',
        label: [{ languageCode: LanguageCode.zh_Hans, value: '自提点ID' }],
        nullable: true,
      },
      {
        name: 'pickupCode',
        type: 'string',
        label: [{ languageCode: LanguageCode.zh_Hans, value: '自提码' }],
        nullable: true,
      },
      {
        name: 'deliveryType',
        type: 'string',
        label: [{ languageCode: LanguageCode.zh_Hans, value: '配送方式' }],
        defaultValue: 'logistics',
        nullable: true,
      },
      {
        name: 'deliveryTimeSlot',
        type: 'string',
        label: [{ languageCode: LanguageCode.zh_Hans, value: '配送时间段' }],
        nullable: true,
      },
    ],
  },

  // ===== 插件注册 =====
  plugins: [
    // ===== 管理后台UI插件 =====
    AdminUiPlugin.init({
      route: 'admin',
      port: ADMIN_API_PORT,
      // 静态资源路径
      adminUiConfig: {
        brand: '校园商城',
        hideVendureBranding: false,
        defaultLanguage: LanguageCode.zh_Hans,
        availableLanguages: [LanguageCode.zh_Hans, LanguageCode.en],
      },
    }),

    // ===== 资源服务器插件 =====
    AssetServerPlugin.init({
      route: 'assets',
      assetUploadDir: ASSET_UPLOAD_DIR,
      // 使用MinIO作为存储后端的策略
      // 开发环境使用本地存储，生产环境使用MinIO
      storageStrategyFactory: undefined,
      // 图片预览配置
      previewStrategy: undefined,
      // 命名策略
      namingStrategy: undefined,
    }),

    // ===== 邮件插件 =====
    EmailPlugin.init({
      // 开发环境使用文件传输器
      ...(isDevelopment
        ? {
            transport: {
              type: 'file',
              raw: false,
              outputPath: './static/emails',
            },
          }
        : {
            // 生产环境使用SMTP（配置从环境变量读取）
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
      // 邮件模板处理程序
      handlers: defaultEmailHandlers,
      // 邮件模板路径
      templatePath: './static/email/templates',
      // 邮件全局变量
      globalTemplateVars: {
        fromAddress: process.env.EMAIL_FROM || 'noreply@campus-mall.com',
        storefrontUrl: process.env.STOREFRONT_URL || 'http://localhost:3000',
      },
    }),

    // ===== 默认搜索插件 =====
    DefaultSearchPlugin.init({
      // 索引持续时间（毫秒）
      indexStockStatus: true,
    }),

    // ===== JobQueue插件 =====
    DefaultJobQueuePlugin.init({}),

    // ===== 自定义插件（M2-M7） =====
    // M2: 商品扩展插件（自定义字段和GraphQL扩展已在上方配置）

    // M4: 学生管理插件
    // StudentPlugin,

    // M5: 自提点管理插件
    // PickupPointPlugin,

    // M6: 微信支付插件
    // WechatPayPlugin,

    // M7: 微信小程序API插件
    // WechatMpPlugin,
  ],

  // ===== 日志配置 =====
  logger: undefined, // 使用默认日志（后续可配置winston等）

  // ===== 默认语言配置 =====
  defaultLanguageCode: LanguageCode.zh_Hans,
};

// ==================== 运行时配置合并 ====================

/**
 * 获取运行时Vendure配置
 * 根据环境变量动态调整配置
 * @returns 运行时配置
 */
export function getRuntimeVendureConfig(): RuntimeVendureConfig {
  const config = vendureConfig;

  // 生产环境 — 启用 schema 同步（无迁移文件时自动建表）
  if (isProduction) {
    config.dbConnectionOptions = {
      ...config.dbConnectionOptions,
      synchronize: true,
      logging: ['error'],
    } as any;
  }

  // 超级管理员配置
  if (!process.env.SUPERADMIN_USERNAME && isProduction) {
    Logger.warn('未设置超级管理员用户名，使用默认配置，生产环境请务必修改！');
  }

  return config as RuntimeVendureConfig;
}

/**
 * 初始化服务（启动前置操作）
 * 检查并初始化必要的外部服务
 */
export async function initializeServices(): Promise<void> {
  Logger.info('正在初始化校园商城外部服务...');

  try {
    // 初始化MinIO存储桶
    if (process.env.MINIO_ENDPOINT) {
      await ensureBucketExists();
      Logger.info('MinIO存储桶检查完成');
    }
  } catch (error) {
    Logger.error(
      `MinIO服务初始化失败: ${(error as Error).message}，文件上传功能可能不可用`,
    );
  }
}

/**
 * 配置摘要（用于启动日志）
 * 返回关键配置信息（脱敏）
 */
export function getConfigSummary(): Record<string, string> {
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
