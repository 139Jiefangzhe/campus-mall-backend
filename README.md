# 校园商城 (Campus Mall)

基于 [Vendure](https://vendure.io/) v3.x 二次开发的校园电商平台后端，专为微信小程序场景设计。

## 项目概览

| 项目 | 说明 |
|------|------|
| 框架 | Vendure v3.x (Node.js + TypeScript) |
| 数据库 | PostgreSQL 15+ |
| 缓存/Session | Redis 7+ |
| 文件存储 | MinIO (S3兼容) |
| API | GraphQL |
| 总代码量 | 76个 TypeScript 文件，17000+ 行代码 |

## 功能模块

### M1: 项目脚手架
- Vendure 初始化与配置
- PostgreSQL 数据库连接
- Redis 连接（Session、缓存、JobQueue）
- MinIO 对象存储配置
- 健康检查 API
- Docker Compose 编排

### M2: 商品与分类
- Product 自定义字段扩展（isNew、tags、deliveryTypes、weeklySales、originalPrice）
- 6大分类 + 13个子分类初始化
- 8个示例商品种子数据
- GraphQL Shop API 扩展（按分类/标签筛选、搜索、热销榜单、新品推荐）

### M3: 订单与配送
- 三种 FulfillmentHandler（物流快递、到校自提、送货上门）
- 自提码生成（6位随机码）
- 订单超时自动取消（15分钟，JobQueue实现）
- 退款处理（对接微信支付退款API）

### M4: 学生管理插件
- Student 实体（学校、年级、班级、宿舍号）
- ParentStudentBinding 实体（家长-学生绑定关系）
- GraphQL Admin API（CRUD、筛选、权限校验）
- GraphQL Shop API（查询、新增绑定、设置默认）

### M5: 自提点管理插件
- PickupPoint 实体（名称、地址、经纬度、营业时间）
- GraphQL Admin API（CRUD、启用/禁用）
- GraphQL Shop API（列表查询、最近自提点推荐、Haversine距离计算）

### M6: 微信支付集成
- 微信支付 V3 SDK 封装（统一下单、查询、退款、验签）
- Vendure PaymentHandler 实现
- 支付回调处理（Redis分布式锁幂等性校验）
- 发货信息录入 API
- 退款管理（Admin审核）

### M7: 微信小程序 API
- 微信登录鉴权（code2Session + JWT签发/刷新）
- 购物车 API（查询、添加、更新、删除、选中/全选）
- 订单 API（创建含配送方式和学生选择、列表、详情、取消）
- 优惠券 API（查询、领取、使用）
- 积分 API（余额、明细、兑换）
- 微信订阅消息通知

## 快速开始

### 环境要求
- Node.js 20+
- PostgreSQL 15+
- Redis 7+
- MinIO (可选，用于生产环境文件存储)

### 使用 Docker Compose 一键启动

```bash
# 1. 克隆项目
cd campus-mall

# 2. 复制环境变量模板
cp .env.example .env

# 3. 修改 .env 中的配置（数据库密码、微信密钥等）

# 4. 启动所有服务
docker-compose up -d

# 5. 查看日志
docker-compose logs -f vendure
```

### 本地开发

```bash
# 1. 安装依赖
npm install

# 2. 确保 PostgreSQL 和 Redis 已启动

# 3. 复制并配置环境变量
cp .env.example .env
# 编辑 .env 配置数据库连接等信息

# 4. 启动开发服务器
npm run dev

# 5. 导入种子数据
npm run seed
```

### 访问服务

| 服务 | 地址 |
|------|------|
| Shop API | http://localhost:3000/shop-api |
| Admin API | http://localhost:3000/admin-api |
| Admin UI | http://localhost:3000/admin |
| GraphQL Playground | http://localhost:3000/shop-api/playground |
| 健康检查 | http://localhost:3000/health |
| MinIO 控制台 | http://localhost:9001 |

### 环境变量配置

```env
# 数据库
DB_HOST=localhost
DB_PORT=5432
DB_NAME=campus_mall
DB_USERNAME=postgres
DB_PASSWORD=your_password

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# MinIO
MINIO_ENDPOINT=localhost
MINIO_PORT=9000
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin

# 微信支付
WECHAT_MCH_ID=your_mch_id
WECHAT_APPID=your_appid
WECHAT_API_V3_KEY=your_api_v3_key
WECHAT_PRIVATE_KEY_PATH=/path/to/apiclient_key.pem
WECHAT_CERT_SERIAL_NO=your_cert_serial_no

# 微信小程序
WECHAT_MP_APPID=your_mp_appid
WECHAT_MP_SECRET=your_mp_secret

# JWT
JWT_SECRET=your_jwt_secret

# 超级管理员
SUPERADMIN_USERNAME=admin
SUPERADMIN_PASSWORD=admin123
```

## 项目结构

```
src/
├── config/                        # 配置文件
│   ├── vendure-config.ts          # Vendure主配置
│   ├── database.config.ts         # 数据库配置
│   ├── redis.config.ts            # Redis配置
│   ├── minio.config.ts            # MinIO配置
│   └── wechat.config.ts           # 微信配置
├── plugins/
│   ├── product-extension-plugin/  # M2: 商品扩展
│   ├── order-delivery-plugin/     # M3: 订单配送
│   ├── student-plugin/            # M4: 学生管理
│   ├── pickup-point-plugin/       # M5: 自提点管理
│   ├── wechat-pay-plugin/         # M6: 微信支付
│   └── wechat-mp-plugin/          # M7: 小程序API
├── common/                        # 公共代码
│   ├── constants.ts               # 常量定义
│   ├── enums.ts                   # 枚举定义
│   ├── types.ts                   # 类型定义
│   └── utils.ts                   # 工具函数
├── entity/                        # 实体注册
├── api/                           # API扩展
├── index.ts                       # 入口文件
└── seed.ts                        # 种子数据
```

## API 文档

### Shop API（小程序端）

```graphql
# 微信登录
mutation WechatLogin($code: String!) {
  wechatLogin(code: $code) {
    token
    refreshToken
    expiresIn
  }
}

# 查询商品（按分类）
query ProductsByCategory($categoryId: ID!) {
  productsByCategory(categoryId: $categoryId) {
    items {
      id
      name
      description
      customFields {
        isNew
        tags
        originalPrice
        weeklySales
      }
    }
  }
}

# 创建订单
mutation CreateShopOrder($input: CreateShopOrderInput!) {
  createShopOrder(input: $input) {
    id
    code
    total
    customFields {
      deliveryType
      pickupCode
    }
  }
}
```

### Admin API（管理后台）

```graphql
# 查询学生列表
query StudentsAdmin($options: StudentListOptions) {
  studentsAdmin(options: $options) {
    items {
      id
      name
      schoolName
      grade
      class
    }
    totalItems
  }
}

# 管理自提点
mutation CreatePickupPoint($input: CreatePickupPointInput!) {
  createPickupPoint(input: $input) {
    id
    name
    address
    isActive
  }
}
```

## 关键设计决策

### 1. 数据库选型 - PostgreSQL
- Vendure 官方推荐，TypeORM 兼容性最佳
- JSONB 类型支持灵活的自定义字段存储
- 强大的全文搜索能力

### 2. 缓存策略 - Redis
- Session 存储（24小时过期）
- 业务缓存（商品信息、分类树）
- Job Queue 后端（订单超时处理）
- 支付回调幂等性锁

### 3. 文件存储 - MinIO
- S3 API 兼容，可无缝切换至阿里云OSS、腾讯云COS
- 预签名 URL 保护私有文件
- 商品图片、用户头像、退换货凭证

### 4. 支付安全
- Redis 分布式锁确保回调幂等性
- RSA-SHA256 签名 + AES-GCM 加密
- 30秒锁超时防止死锁
- 发货信息录入满足微信交易结算管理要求

### 5. 配送方式设计
| 配送方式 | 特点 | 适用场景 |
|---------|------|---------|
| 物流快递 | 标准快递，短信通知 | 普通商品 |
| 到校自提 | 6位自提码，3天有效 | 文具、零食等小件 |
| 送货上门 | 可选时间段，宿舍直达 | 大件商品、急需 |

## 开发团队

| 模块 | 角色 | 文件数 | 代码行数 |
|------|------|--------|---------|
| M1 | 基础架构师 | 17 | ~3,600 |
| M2 | 商品模块开发者 | 10 | ~3,000 |
| M3 | 订单系统开发者 | 14 | ~3,050 |
| M4+M5 | 业务模块开发者 | 14 | ~2,360 |
| M6 | 支付模块开发者 | 11 | ~2,580 |
| M7 | 小程序API开发者 | 19 | ~3,800 |
| **合计** | - | **76** | **17,000+** |

## 许可证

MIT
