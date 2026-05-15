# Vendure v3 API 兼容性迁移计划

## 当前状态
- 76 个 TypeScript 文件存在 API 不兼容问题
- npm install 成功，但 npm run build 失败
- 需要系统性重写而非补丁修复

## 错误分类与修复策略

### Class A: 核心配置修复（影响全局，最先修复）
- [ ] **A1** `src/config/vendure-config.ts` - AuthOptions/ApiOptions/ShippingOptions/OrderOptions 字段不匹配
- [ ] **A2** `src/config/redis.config.ts` - 检查导出函数是否与 vendure-config.ts 的导入匹配
- [ ] **A3** `src/index.ts` - bootstrap 返回值、Logger 使用方式

### Class B: 导入路径修复（批量处理）
- [ ] **B1** 所有 plugin 文件 - `Resolver/Query/Mutation/Args` 从 `@nestjs/graphql` 导入
- [ ] **B2** 所有 plugin 文件 - `Logger` 改为静态方法调用
- [ ] **B3** 所有 plugin 文件 - schema string 改为 `gql` DocumentNode
- [ ] **B4** 所有 plugin 文件 - `LanguageCode` 字符串改为枚举值

### Class C: 插件业务逻辑修复
- [ ] **C1** `order-delivery-plugin` - FulfillmentHandler API 适配
- [ ] **C2** `wechat-pay-plugin` - PaymentHandler API 适配
- [ ] **C3** `wechat-mp-plugin` - OrderService API 变更适配
- [ ] **C4** `student-plugin` - Service/Resolver API 适配
- [ ] **C5** `pickup-point-plugin` - Service/Resolver API 适配

### Class D: 工具函数和种子数据
- [ ] **D1** `src/common/utils.ts` - 检查 Vendure API 引用
- [ ] **D2** `src/seed.ts` - 种子数据 API 适配（可延后）

## 智能体分配

| 智能体 | 负责 | 文件数 | 依赖 |
|--------|------|--------|------|
| FixAgent-A | A1-A3 核心配置 | 3 | 无 |
| FixAgent-B | B1-B4 批量导入修复 | ~40 | 无（批量脚本） |
| FixAgent-C1C2 | C1-C2 订单+支付 | ~15 | A完成 |
| FixAgent-C3C4C5 | C3-C4-C5 小程序+学生+自提点 | ~18 | A完成 |
| FixAgent-D | D1-D2 工具+种子 | 2 | C完成 |

## 执行顺序
```
Phase 1: FixAgent-A 修复核心配置
    ↓
Phase 2: FixAgent-B + FixAgent-C1C2 + FixAgent-C3C4C5 并行
    ↓
Phase 3: FixAgent-D 修复工具和种子
    ↓
Phase 4: npm run build 验证
    ↓
Phase 5: 如有剩余错误，针对性修复
```
