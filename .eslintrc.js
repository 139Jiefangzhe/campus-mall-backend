/**
 * ============================================================================
 * 模块名: ESLint配置
 * 作者: Campus Mall Team
 * 创建日期: 2024-01-15
 * 描述: ESLint代码质量检查配置，集成TypeScript和Prettier规则
 * ============================================================================
 */

module.exports = {
  // 使用TypeScript ESLint解析器
  parser: '@typescript-eslint/parser',

  // 解析器选项
  parserOptions: {
    // ECMAScript版本
    ecmaVersion: 2021,
    // 使用模块系统
    sourceType: 'module',
    // 项目tsconfig路径
    project: 'tsconfig.json',
    // 额外文件类型
    extraFileExtensions: ['.ts'],
  },

  // 继承的规则集
  extends: [
    // ESLint推荐规则
    'eslint:recommended',
    // TypeScript推荐规则
    'plugin:@typescript-eslint/recommended',
    // TypeScript类型检查推荐规则
    'plugin:@typescript-eslint/recommended-requiring-type-checking',
  ],

  // 使用的插件
  plugins: [
    '@typescript-eslint',
  ],

  // 根配置（不再向上查找）
  root: true,

  // 环境配置
  env: {
    // Node.js环境
    node: true,
    // Jest测试环境
    jest: true,
    // ES2021
    es2021: true,
  },

  // 忽略的文件
  ignorePatterns: [
    '.eslintrc.js',
    'jest.config.js',
    'jest.setup.js',
    'dist/',
    'node_modules/',
    'coverage/',
    '*.js',
  ],

  // 自定义规则
  rules: {
    // ===== TypeScript规则 =====

    // 要求函数返回类型显式声明（关闭，允许类型推断）
    '@typescript-eslint/explicit-function-return-type': 'off',

    // 要求模块导出显式声明返回类型（关闭）
    '@typescript-eslint/explicit-module-boundary-types': 'off',

    // 禁止any类型（警告级别，开发中允许临时使用）
    '@typescript-eslint/no-explicit-any': 'warn',

    // 禁止未使用的变量（忽略下划线前缀的参数）
    '@typescript-eslint/no-unused-vars': ['error', {
      argsIgnorePattern: '^_',
      varsIgnorePattern: '^_',
    }],

    // 禁止使用非空断言（允许，但要谨慎使用）
    '@typescript-eslint/no-non-null-assertion': 'warn',

    // 要求一致的类型导入
    '@typescript-eslint/consistent-type-imports': ['warn', {
      prefer: 'type-imports',
    }],

    // 禁止空函数（允许空catch和命名函数）
    '@typescript-eslint/no-empty-function': ['warn', {
      allow: ['arrowFunctions', 'methods', 'constructors'],
    }],

    // ===== ESLint通用规则 =====

    // 要求使用严格相等（===和!==）
    eqeqeq: ['error', 'always', { null: 'ignore' }],

    // 禁止console（警告级别，开发环境允许）
    'no-console': process.env.NODE_ENV === 'production' ? 'warn' : 'off',

    // 禁止debugger（生产环境错误，开发环境警告）
    'no-debugger': process.env.NODE_ENV === 'production' ? 'error' : 'warn',

    // 禁止多个空行
    'no-multiple-empty-lines': ['warn', { max: 2 }],

    // 禁止尾随空格
    'no-trailing-spaces': 'warn',

    // 要求分号（TypeScript风格）
    semi: ['error', 'always'],

    // 引号风格（单引号）
    quotes: ['error', 'single', {
      avoidEscape: true,
      allowTemplateLiterals: true,
    }],

    // 对象大括号间距
    'object-curly-spacing': ['warn', 'always'],

    // 数组中括号间距
    'array-bracket-spacing': ['warn', 'never'],

    // 逗号风格（末尾不强制）
    'comma-dangle': ['warn', 'always-multiline'],
  },

  // 全局变量定义
  globals: {
    NodeJS: true,
  },
};
