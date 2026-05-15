/**
 * ============================================================================
 * 模块名: Jest测试配置
 * 作者: Campus Mall Team
 * 创建日期: 2024-01-15
 * 描述: Jest单元测试配置，支持TypeScript、路径别名和覆盖率报告
 * ============================================================================
 */

module.exports = {
  // 使用ts-jest处理TypeScript文件
  preset: 'ts-jest',

  // 测试环境
  testEnvironment: 'node',

  // 测试文件匹配模式
  testMatch: [
    '**/__tests__/**/*.spec.ts',
    '**/__tests__/**/*.test.ts',
    '**/*.(spec|test).ts',
  ],

  // 忽略的路径
  testPathIgnorePatterns: [
    '/node_modules/',
    '/dist/',
    '/.git/',
  ],

  // 模块路径别名映射（与tsconfig.json保持一致）
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@config/(.*)$': '<rootDir>/src/config/$1',
    '^@plugins/(.*)$': '<rootDir>/src/plugins/$1',
    '^@common/(.*)$': '<rootDir>/src/common/$1',
    '^@entity/(.*)$': '<rootDir>/src/entity/$1',
  },

  // 覆盖率配置
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/index.ts',
    '!src/**/__tests__/**',
    '!src/**/mocks/**',
  ],

  // 覆盖率输出目录
  coverageDirectory: 'coverage',

  // 覆盖率报告格式
  coverageReporters: [
    'text',
    'text-summary',
    'lcov',
    'html',
    'json',
  ],

  // 覆盖率阈值（可根据项目实际情况调整）
  coverageThreshold: {
    global: {
      branches: 60,
      functions: 60,
      lines: 60,
      statements: 60,
    },
  },

  // 设置超时时间（异步测试可能需要更长时间）
  testTimeout: 10000,

  // 全局设置
  globals: {
    'ts-jest': {
      // ts-jest配置
      tsconfig: 'tsconfig.json',
      // 诊断信息（开发环境启用，CI环境禁用）
      diagnostics: {
        ignoreCodes: [151001],
      },
    },
  },

  // 设置文件（测试执行前运行的模块）
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],

  // 是否显示详细日志
  verbose: true,

  // 失败时停止的测试套件数量（0表示不停止）
  bail: 0,

  // 是否清除每个测试间的Mock
  clearMocks: true,

  // 是否重置每个测试间的Mock状态
  resetMocks: false,

  // 是否恢复每个测试间的Mock实现
  restoreMocks: false,

  // 最大工作进程数（默认可用CPU核心数的50%）
  maxWorkers: '50%',

  // 错误发生时显示差异的行数
  errorOnDeprecated: true,
};
