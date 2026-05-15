/**
 * ============================================================================
 * 模块名: Jest测试环境初始化
 * 作者: Campus Mall Team
 * 创建日期: 2024-01-15
 * 描述: Jest测试前的全局初始化设置，包括环境变量和Mock配置
 * ============================================================================
 */

// 加载测试环境变量
require('dotenv').config({ path: '.env.test' });

// 设置测试环境的默认变量
process.env.NODE_ENV = 'test';
process.env.DB_HOST = process.env.DB_HOST || 'localhost';
process.env.DB_PORT = process.env.DB_PORT || '5432';
process.env.DB_NAME = process.env.DB_NAME || 'campus_mall_test';
process.env.DB_USERNAME = process.env.DB_USERNAME || 'postgres';
process.env.DB_PASSWORD = process.env.DB_PASSWORD || 'postgres';
process.env.REDIS_HOST = process.env.REDIS_HOST || 'localhost';
process.env.REDIS_PORT = process.env.REDIS_PORT || '6379';
process.env.COOKIE_SECRET = 'test_cookie_secret';
process.env.JWT_SECRET = 'test_jwt_secret';

// 全局Mock：console方法（避免测试输出混乱）
global.console = {
  ...console,
  // 测试中保留log，如需过滤可注释下面这行
  // log: jest.fn(),
  debug: jest.fn(),
  // 保留error和warn用于调试
  // error: jest.fn(),
  // warn: jest.fn(),
};

// 全局超时设置
jest.setTimeout(10000);

// 在每个测试后清理
afterEach(() => {
  jest.clearAllMocks();
});
