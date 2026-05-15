"use strict";
/**
 * 模块名：商品扩展插件
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 * 描述：Vendure 商品扩展插件主入口
 *       负责注册自定义字段、GraphQL Schema 扩展、Resolver、Service 等
 *       所有功能通过 Vendure Plugin 机制实现，不修改核心源码
 */
var __esDecorate = (this && this.__esDecorate) || function (ctor, descriptorIn, decorators, contextIn, initializers, extraInitializers) {
    function accept(f) { if (f !== void 0 && typeof f !== "function") throw new TypeError("Function expected"); return f; }
    var kind = contextIn.kind, key = kind === "getter" ? "get" : kind === "setter" ? "set" : "value";
    var target = !descriptorIn && ctor ? contextIn["static"] ? ctor : ctor.prototype : null;
    var descriptor = descriptorIn || (target ? Object.getOwnPropertyDescriptor(target, contextIn.name) : {});
    var _, done = false;
    for (var i = decorators.length - 1; i >= 0; i--) {
        var context = {};
        for (var p in contextIn) context[p] = p === "access" ? {} : contextIn[p];
        for (var p in contextIn.access) context.access[p] = contextIn.access[p];
        context.addInitializer = function (f) { if (done) throw new TypeError("Cannot add initializers after decoration has completed"); extraInitializers.push(accept(f || null)); };
        var result = (0, decorators[i])(kind === "accessor" ? { get: descriptor.get, set: descriptor.set } : descriptor[key], context);
        if (kind === "accessor") {
            if (result === void 0) continue;
            if (result === null || typeof result !== "object") throw new TypeError("Object expected");
            if (_ = accept(result.get)) descriptor.get = _;
            if (_ = accept(result.set)) descriptor.set = _;
            if (_ = accept(result.init)) initializers.unshift(_);
        }
        else if (_ = accept(result)) {
            if (kind === "field") initializers.unshift(_);
            else descriptor[key] = _;
        }
    }
    if (target) Object.defineProperty(target, contextIn.name, descriptor);
    done = true;
};
var __runInitializers = (this && this.__runInitializers) || function (thisArg, initializers, value) {
    var useValue = arguments.length > 2;
    for (var i = 0; i < initializers.length; i++) {
        value = useValue ? initializers[i].call(thisArg, value) : initializers[i].call(thisArg);
    }
    return useValue ? value : void 0;
};
var __setFunctionName = (this && this.__setFunctionName) || function (f, name, prefix) {
    if (typeof name === "symbol") name = name.description ? "[".concat(name.description, "]") : "";
    return Object.defineProperty(f, "name", { configurable: true, value: prefix ? "".concat(prefix, " ", name) : name });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductExtensionPlugin = void 0;
const core_1 = require("@vendure/core");
const product_extension_service_1 = require("./services/product-extension.service");
const shop_resolver_1 = require("./api/shop-resolver");
const admin_resolver_1 = require("./api/admin-resolver");
const schema_extensions_1 = require("./api/schema-extensions");
// ============================================
// 插件定义
// ============================================
/**
 * ProductExtensionPlugin - 商品扩展插件
 *
 * 本插件通过 Vendure 的插件系统扩展了以下功能：
 *
 * 1. 自定义字段扩展：
 *    - isNew: 新品标记（boolean）
 *    - tags: 商品标签数组（string[]）
 *    - deliveryTypes: 配送方式数组（string[]）
 *    - weeklySales: 周销量（number）
 *    - originalPrice: 原价（number）
 *
 * 2. Shop API 扩展：
 *    - productsByCategory: 按分类筛选
 *    - productsByTag: 按标签筛选
 *    - searchProducts: 名称模糊搜索
 *    - hotProducts: 热销榜单
 *    - newProducts: 新品推荐
 *
 * 3. Admin API 扩展：
 *    - 批量标签管理
 *    - 新品标记批量设置
 *    - 周销量调整
 *    - 配送方式批量更新
 *    - 销量统计报表
 *
 * 使用方式：在 VendureConfig 的 plugins 数组中引入本插件即可
 * import { ProductExtensionPlugin } from './plugins/product-extension-plugin/product-extension.plugin';
 * plugins: [ProductExtensionPlugin]
 */
let ProductExtensionPlugin = (() => {
    let _classDecorators = [(0, core_1.VendurePlugin)({
            // ============================================
            // 导入的模块
            // ============================================
            // PluginCommonModule 提供了 Vendure 核心服务的访问
            imports: [core_1.PluginCommonModule],
            // ============================================
            // 提供的服务（Provider）
            // ============================================
            // 注册 Service 和 Resolver，使其可以被 NestJS 依赖注入系统管理
            providers: [
                // 业务逻辑服务
                product_extension_service_1.ProductExtensionService,
                // Shop API GraphQL Resolver
                shop_resolver_1.ProductExtensionShopResolver,
                // Admin API GraphQL Resolver
                admin_resolver_1.ProductExtensionAdminResolver,
            ],
            // ============================================
            // Shop API 配置
            // ============================================
            // 注册 Shop API 的 GraphQL schema 扩展和 resolver
            shopApiExtensions: {
                // GraphQL schema 类型定义
                schema: schema_extensions_1.shopSchemaExtensions,
                // 处理查询的 resolver
                resolvers: [shop_resolver_1.ProductExtensionShopResolver],
            },
            // ============================================
            // Admin API 配置
            // ============================================
            // 注册 Admin API 的 GraphQL schema 扩展和 resolver
            adminApiExtensions: {
                // GraphQL schema 类型定义
                schema: schema_extensions_1.adminSchemaExtensions,
                // 处理查询的 resolver
                resolvers: [admin_resolver_1.ProductExtensionAdminResolver],
            },
            // ============================================
            // Admin UI 扩展配置
            // ============================================
            // 注册 Admin UI 的自定义组件（用于在后台管理界面显示自定义字段）
            adminUiExtensions: {
                // UI 扩展路径
                extensionPath: __dirname,
                // 自定义导航菜单和页面配置
                // 使用 Vendure 内置的自定义字段渲染，无需额外 UI 组件
            },
            // ============================================
            // 配置兼容性
            // ============================================
            // 声明本插件的兼容性信息
            compatibility: '^3.0.0',
        })];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    var ProductExtensionPlugin = _classThis = class {
        /**
         * 配置中间件（可选）
         * 如果需要对请求进行统一处理，可以在此配置中间件
         */
        configure(consumer) {
            // 当前无需中间件
            // 如需添加日志、认证检查等中间件，可在此配置
        }
    };
    __setFunctionName(_classThis, "ProductExtensionPlugin");
    (() => {
        const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
        __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
        ProductExtensionPlugin = _classThis = _classDescriptor.value;
        if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        __runInitializers(_classThis, _classExtraInitializers);
    })();
    return ProductExtensionPlugin = _classThis;
})();
exports.ProductExtensionPlugin = ProductExtensionPlugin;
