# Vendure v3 API 兼容性参考

> 本文档记录 Vendure v3 实际类型定义，用于修复代码中的 API 不兼容问题。

---

## 1. Logger（日志）

### ❌ 错误用法
```typescript
import { logger } from '@vendure/core';  // 不存在此导出
logger.info('message');  // logger 不是实例
new Logger('context').info('message');  // 错误：不是实例方法
```

### ✅ 正确用法
```typescript
import { Logger } from '@vendure/core';

// 静态方法
Logger.info('message', 'context');
Logger.warn('message', 'context');
Logger.error('message', 'context', trace);
Logger.verbose('message', 'context');
Logger.debug('message', 'context');
```

### 签名
```typescript
class Logger {
  static info(message: string, context?: string): void;
  static warn(message: string, context?: string): void;
  static error(message: string, context?: string, trace?: string): void;
  static verbose(message: string, context?: string): void;
  static debug(message: string, context?: string): void;
}
```

---

## 2. AuthOptions（认证配置）

### ❌ 错误用法
```typescript
authOptions: {
  cookieSecret: 'xxx',           // ❌ 不存在
  tokenMethod: 'bearer',         // ✅ 存在
  sessionDuration: '24h',        // ✅ 存在
  requireVerification: false,    // ✅ 存在
  customAuthenticationStrategy: [],  // ❌ 不存在
  jwtTokenSecret: 'xxx',         // ❌ 不存在
  jwtTokenExpiry: '7d',          // ❌ 不存在
}
```

### ✅ 正确用法
```typescript
authOptions: {
  tokenMethod: 'bearer',                    // ✅
  sessionDuration: '24h',                   // ✅
  requireVerification: false,               // ✅
  cookieOptions: {                          // ✅ CookieOptions 对象
    secret: 'cookie-secret',
  },
  superadminCredentials: {                  // ✅ SuperadminCredentials
    identifier: 'admin',
    password: 'admin123',
  },
  // JWT 由 Vendure 内部管理，不需要外部配置
}
```

### 完整 AuthOptions 接口
```typescript
interface AuthOptions {
  disableAuth?: boolean;
  tokenMethod?: 'cookie' | 'bearer' | ReadonlyArray<'cookie' | 'bearer' | 'api-key'>;
  cookieOptions?: CookieOptions;            // 包含 secret, path, domain, etc.
  authTokenHeaderKey?: string;              // 默认 'vendure-auth-token'
  apiKeyHeaderKey?: string;                 // 默认 'vendure-api-key'
  sessionDuration?: string | number;        // 默认 '1y'
  sessionCacheStrategy?: SessionCacheStrategy;
  sessionCacheTTL?: string | number;        // 默认 300
  requireVerification?: boolean;            // 默认 true
  verificationTokenDuration?: string | number; // 默认 '7d'
  superadminCredentials?: SuperadminCredentials;  // 包含 identifier + password
  shopAuthenticationStrategy?: AuthenticationStrategy[];
  adminAuthenticationStrategy?: AuthenticationStrategy[];
  customPermissions?: PermissionDefinition[];
  passwordHashingStrategy?: PasswordHashingStrategy;
  adminApiKeyStrategy?: ApiKeyStrategy;
  shopApiKeyStrategy?: ApiKeyStrategy;
  passwordValidationStrategy?: PasswordValidationStrategy;
  verificationTokenStrategy?: VerificationTokenStrategy;
  entityAccessControlStrategy?: EntityAccessControlStrategy;
}
```

### SuperadminCredentials
```typescript
interface SuperadminCredentials {
  identifier: string;   // 默认 'superadmin'
  password: string;     // 默认 'superadmin'
}
```

---

## 3. ApiOptions（API 配置）

### ❌ 错误用法
```typescript
apiOptions: {
  port: 3000,
  bodySizeLimit: '10mb',      // ❌ 不存在此字段
  middleware: [],              // ✅ 存在
}
```

### ✅ 正确用法
```typescript
apiOptions: {
  port: 3000,                  // ✅
  adminApiPath: 'admin-api',   // ✅
  shopApiPath: 'shop-api',     // ✅
  cors: { origin: true },      // ✅
  middleware: [],              // ✅
  introspection: true,         // ✅ 控制 GraphQL introspection
  // bodySizeLimit 不存在，如需限制请求体大小需自定义 middleware
}
```

### 完整 ApiOptions 接口（关键字段）
```typescript
interface ApiOptions {
  hostname?: string;           // 默认 ''
  port: number;                // 默认 3000
  adminApiPath?: string;       // 默认 'admin-api'
  shopApiPath?: string;        // 默认 'shop-api'
  adminApiPlayground?: boolean; // ⚠️ deprecated，使用 @vendure/graphiql-plugin
  shopApiPlayground?: boolean;  // ⚠️ deprecated
  adminApiDebug?: boolean;     // 默认 false
  shopApiDebug?: boolean;      // 默认 false
  shopListQueryLimit?: number; // 默认 100
  adminListQueryLimit?: number;// 默认 1000
  adminApiValidationRules?: Array<(context: ValidationContext) => any>;
  shopApiValidationRules?: Array<(context: ValidationContext) => any>;
  channelTokenKey?: string;    // 默认 'vendure-token'
  cors?: boolean | CorsOptions;// 默认 { origin: true, credentials: true }
  middleware?: Middleware[];   // 默认 []
  trustProxy?: TrustProxyOptions; // 默认 false
  apolloServerPlugins?: ApolloServerPlugin[];
  introspection?: boolean;     // 默认 true
  // ❌ 没有 bodySizeLimit
}
```

---

## 4. ShippingOptions（配送配置）

### ❌ 错误用法
```typescript
shippingOptions: {
  shippingCalculators: [],     // ✅ 但字段名可能不同
  shippingMethods: [],         // ❌ 不存在此字段
  fulfillmentHandlers: [],     // ✅ 存在
}
```

### ✅ 正确用法
```typescript
shippingOptions: {
  shippingEligibilityCheckers: [],  // ✅ ShippingEligibilityChecker[]
  shippingCalculators: [],          // ✅ ShippingCalculator[]
  shippingLineAssignmentStrategy?: ShippingLineAssignmentStrategy;
  fulfillmentHandlers: [],          // ✅ FulfillmentHandler[]
  process?: Array<FulfillmentProcess<any>>;  // ✅ 替代 customFulfillmentProcess
}
```

### ❌ 不存在 shippingMethods 字段
`shippingMethods` 不是配置选项，而是运行时通过 Admin API 创建的数据实体。

---

## 5. bootstrap（启动函数）

### ❌ 错误用法
```typescript
const { app } = await bootstrap(vendureConfig);
// bootstrap 返回的不是 { app }
```

### ✅ 正确用法
```typescript
import { bootstrap } from '@vendure/core';

const app = await bootstrap(vendureConfig);
// app 是 INestApplication 实例

// 注册健康检查
app.use('/health', (req, res) => {
  res.json({ status: 'ok' });
});
```

---

## 6. OrderOptions（订单配置）

### ❌ 错误用法
```typescript
orderOptions: {
  orderProcess: [{ name: 'default', process: defaultOrderProcess }],  // ❌ 格式错误
  paymentProcess: [{ name: 'default', process: defaultPaymentProcess }], // ❌ 格式错误
  mergeStrategy: 'default',  // ❌ 应该是 OrderMergeStrategy 实例
}
```

### ✅ 正确用法
```typescript
orderOptions: {
  process: [defaultOrderProcess],        // ✅ Array<OrderProcess>
  // paymentProcess 移到 paymentOptions.process
  mergeStrategy: new MergeOrdersStrategy(), // ✅ OrderMergeStrategy 实例
  // ...
}
```

---

## 7. PaymentOptions（支付配置）

### ✅ 正确用法
```typescript
paymentOptions: {
  paymentMethodHandlers: [dummyPaymentHandler, wechatPayHandler],  // ✅
  paymentMethodEligibilityCheckers: [],  // ✅
  process: [defaultPaymentProcess],      // ✅ 替代 customPaymentProcess
  refundProcess: [defaultRefundProcess], // ✅
}
```

---

## 8. LanguageCode（语言枚举）

### ❌ 错误用法
```typescript
availableLanguages: ['zh_CN', 'en'],  // ❌ 字符串不正确
defaultLanguage: 'zh_CN',             // ❌
```

### ✅ 正确用法
```typescript
import { LanguageCode } from '@vendure/core';

availableLanguages: [LanguageCode.zh_CN, LanguageCode.en],  // ✅
defaultLanguage: LanguageCode.zh_CN,                        // ✅
```

### 注意
`LanguageCode` 从 `@vendure/common/lib/generated-types` 导出，也可从 `@vendure/core` 获取。

---

## 9. GraphQL Decorators（GraphQL 装饰器）

### ❌ 错误用法
```typescript
import { Resolver, Query, Mutation, Args } from '@vendure/core';
```

### ✅ 正确用法
```typescript
import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
```

### Vendure 提供的装饰器
```typescript
// 从 @vendure/core 导入
import { 
  Allow,           // 权限控制
  Ctx,             // RequestContext
  TransactionalConnection,
  RequestContext,
  ID,
  // ...
} from '@vendure/core';

// 从 @nestjs/graphql 导入
import {
  Resolver,
  Query,
  Mutation,
  Args,
  Int,
  Float,
  ObjectType,
  Field,
  InputType,
} from '@nestjs/graphql';
```

---

## 10. Plugin API 扩展

### ❌ 错误用法（schema 是字符串）
```typescript
@VendurePlugin({
  shopApiExtensions: {
    schema: 'type Query { myQuery: String }',  // ❌ 字符串不被接受
    resolvers: [MyResolver],
  },
})
```

### ✅ 正确用法（schema 是 DocumentNode）
```typescript
import gql from 'graphql-tag';

@VendurePlugin({
  shopApiExtensions: {
    schema: gql`type Query { myQuery: String }`,  // ✅ DocumentNode
    resolvers: [MyResolver],
  },
})
```

---

## 11. FulfillmentHandler

### 签名
```typescript
interface FulfillmentHandler<T extends ConfigurableOperationDefOptions = ConfigurableOperationDefOptions> {
  code: string;
  description: string;
  args: ConfigArgDef[];
  defineFulfillmentStates?: (status: FulfillmentState) => FulfillmentState[];
  createFulfillment: (ctx: RequestContext, orders: Order[], items: FulfillmentLineInput[], args: ConfigArg[], handler: T) => CreateFulfillmentResult | Promise<CreateFulfillmentResult>;
  onFulfillmentTransition?: (fromState: string, toState: string, data: FulfillmentTransitionData) => void | Promise<void>;
  onStateTransitionEnd?: (ctx: RequestContext, fromState: string, toState: string, data: FulfillmentTransitionData) => void | Promise<void>;
}
```

---

## 12. PaymentMethodHandler

### 签名
```typescript
interface PaymentMethodHandler<T extends ConfigurableOperationDefOptions = ConfigurableOperationDefOptions> {
  code: string;
  description: string;
  args: ConfigArgDef[];
  createPayment: (ctx: RequestContext, order: Order, amount: Money, args: ConfigArg[], metadata: PaymentMetadata) => CreatePaymentResult | Promise<CreatePaymentResult>;
  settlePayment: (ctx: RequestContext, order: Order, payment: Payment, args: ConfigArg[]) => SettlePaymentResult | Promise<SettlePaymentResult>;
}
```

---

## 13. 不再从 @vendure/core 导出的 API

| 旧 API | 状态 | 替代方案 |
|--------|------|---------|
| `logger` (小写) | ❌ 已移除 | `Logger` (大写静态类) |
| `Resolver` | ❌ 不再导出 | `@nestjs/graphql` |
| `Query` | ❌ 不再导出 | `@nestjs/graphql` |
| `Mutation` | ❌ 不再导出 | `@nestjs/graphql` |
| `Args` | ❌ 不再导出 | `@nestjs/graphql` |
| `Int` | ❌ 不再导出 | `@nestjs/graphql` |
| `Float` | ❌ 不再导出 | `@nestjs/graphql` |
| `ID` | ✅ 仍然导出 | `@vendure/core` |
| `Parent` | ❌ 不再导出 | `@nestjs/graphql` |
| `createAdministrator` | ❌ 不再直接导出 | 使用 AdminService |
| `bootstrap().app` | ❌ 返回值不同 | `bootstrap()` 直接返回 app |
| `cookieSecret` (AuthOptions) | ❌ 字段移除 | `cookieOptions.secret` |
| `jwtTokenSecret` (AuthOptions) | ❌ 字段移除 | 内部管理 |
| `jwtTokenExpiry` (AuthOptions) | ❌ 字段移除 | `sessionDuration` |
| `bodySizeLimit` (ApiOptions) | ❌ 不存在 | 自定义 middleware |
| `shippingMethods` (ShippingOptions) | ❌ 不存在 | 运行时创建 |
