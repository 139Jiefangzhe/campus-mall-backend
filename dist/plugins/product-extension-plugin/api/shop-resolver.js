"use strict";
/**
 * 模块名：商品扩展 Shop API Resolver
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 * 描述：实现 Shop API 的 GraphQL 查询 Resolver
 *       为微信小程序端提供商品筛选、搜索、榜单等功能
 *       所有方法允许公开访问（无需登录）
 */
var __runInitializers = (this && this.__runInitializers) || function (thisArg, initializers, value) {
    var useValue = arguments.length > 2;
    for (var i = 0; i < initializers.length; i++) {
        value = useValue ? initializers[i].call(thisArg, value) : initializers[i].call(thisArg);
    }
    return useValue ? value : void 0;
};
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
var __setFunctionName = (this && this.__setFunctionName) || function (f, name, prefix) {
    if (typeof name === "symbol") name = name.description ? "[".concat(name.description, "]") : "";
    return Object.defineProperty(f, "name", { configurable: true, value: prefix ? "".concat(prefix, " ", name) : name });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductExtensionShopResolver = void 0;
const graphql_1 = require("@nestjs/graphql");
// ============================================
// 查询参数类定义
// ============================================
/**
 * 商品列表分页参数
 * 对应 GraphQL 的 ProductListOptions 输入类型
 */
class ProductListOptionsInput {
}
// ============================================
// Shop API Resolver 类
// ============================================
/**
 * Shop API 商品扩展 Resolver
 *
 * 提供以下查询接口：
 * 1. productsByCategory - 按分类筛选商品
 * 2. productsByTag - 按标签筛选商品
 * 3. searchProducts - 搜索商品（名称模糊匹配）
 * 4. hotProducts - 热销榜单
 * 5. newProducts - 新品推荐
 *
 * 所有接口均为公开访问，不需要用户登录
 */
let ProductExtensionShopResolver = (() => {
    let _classDecorators = [(0, graphql_1.Resolver)()];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    let _instanceExtraInitializers = [];
    let _productsByCategory_decorators;
    let _productsByTag_decorators;
    let _searchProducts_decorators;
    let _hotProducts_decorators;
    let _newProducts_decorators;
    var ProductExtensionShopResolver = _classThis = class {
        constructor(productExtensionService) {
            this.productExtensionService = (__runInitializers(this, _instanceExtraInitializers), productExtensionService);
        }
        // ============================================
        // 按分类筛选商品
        // ============================================
        /**
         * 按分类 ID 筛选商品列表
         *
         * @param ctx - Vendure 请求上下文（自动注入）
         * @param categoryId - 分类/集合 ID
         * @param options - 分页和排序选项
         * @returns 分页的商品列表
         *
         * 使用场景：小程序分类页面，点击分类后展示商品列表
         */
        async productsByCategory(ctx, categoryId, options) {
            // 转换分页参数
            const listOptions = {
                skip: options?.skip ?? 0,
                take: options?.take ?? 20,
                sort: options?.sort,
            };
            // 调用服务层查询
            const result = await this.productExtensionService.findProductsByCategory(ctx, categoryId, listOptions);
            return {
                items: result.items,
                totalItems: result.totalItems,
            };
        }
        // ============================================
        // 按标签筛选商品
        // ============================================
        /**
         * 按标签筛选商品列表
         *
         * @param ctx - Vendure 请求上下文
         * @param tag - 标签值
         * @param options - 分页和排序选项
         * @returns 分页的商品列表
         *
         * 使用场景：小程序首页的 "包邮专区"、"热销榜" 等标签入口
         */
        async productsByTag(ctx, tag, options) {
            const listOptions = {
                skip: options?.skip ?? 0,
                take: options?.take ?? 20,
                sort: options?.sort,
            };
            const result = await this.productExtensionService.findProductsByTag(ctx, tag, listOptions);
            return {
                items: result.items,
                totalItems: result.totalItems,
            };
        }
        // ============================================
        // 搜索商品
        // ============================================
        /**
         * 搜索商品（名称模糊匹配）
         *
         * @param ctx - Vendure 请求上下文
         * @param keyword - 搜索关键字
         * @param options - 分页和排序选项
         * @returns 分页的商品列表
         *
         * 使用场景：小程序搜索页面，用户输入关键字搜索商品
         */
        async searchProducts(ctx, keyword, options) {
            const listOptions = {
                skip: options?.skip ?? 0,
                take: options?.take ?? 20,
                sort: options?.sort,
            };
            const result = await this.productExtensionService.searchProducts(ctx, keyword, listOptions);
            return {
                items: result.items,
                totalItems: result.totalItems,
            };
        }
        // ============================================
        // 热销榜单
        // ============================================
        /**
         * 热销商品榜单
         *
         * @param ctx - Vendure 请求上下文
         * @param limit - 返回数量限制（默认10）
         * @returns 热销商品列表
         *
         * 使用场景：小程序首页 "热销榜" 模块
         */
        async hotProducts(ctx, limit) {
            // 限制最大返回数量，防止性能问题
            const safeLimit = Math.min(limit, 50);
            return this.productExtensionService.getHotProducts(ctx, safeLimit);
        }
        // ============================================
        // 新品推荐
        // ============================================
        /**
         * 新品推荐商品列表
         *
         * @param ctx - Vendure 请求上下文
         * @param limit - 返回数量限制（默认10）
         * @returns 新品商品列表
         *
         * 使用场景：小程序首页 "新品推荐" 模块
         */
        async newProducts(ctx, limit) {
            // 限制最大返回数量
            const safeLimit = Math.min(limit, 50);
            return this.productExtensionService.getNewProducts(ctx, safeLimit);
        }
    };
    __setFunctionName(_classThis, "ProductExtensionShopResolver");
    (() => {
        const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
        _productsByCategory_decorators = [(0, graphql_1.Query)()];
        _productsByTag_decorators = [(0, graphql_1.Query)()];
        _searchProducts_decorators = [(0, graphql_1.Query)()];
        _hotProducts_decorators = [(0, graphql_1.Query)()];
        _newProducts_decorators = [(0, graphql_1.Query)()];
        __esDecorate(_classThis, null, _productsByCategory_decorators, { kind: "method", name: "productsByCategory", static: false, private: false, access: { has: obj => "productsByCategory" in obj, get: obj => obj.productsByCategory }, metadata: _metadata }, null, _instanceExtraInitializers);
        __esDecorate(_classThis, null, _productsByTag_decorators, { kind: "method", name: "productsByTag", static: false, private: false, access: { has: obj => "productsByTag" in obj, get: obj => obj.productsByTag }, metadata: _metadata }, null, _instanceExtraInitializers);
        __esDecorate(_classThis, null, _searchProducts_decorators, { kind: "method", name: "searchProducts", static: false, private: false, access: { has: obj => "searchProducts" in obj, get: obj => obj.searchProducts }, metadata: _metadata }, null, _instanceExtraInitializers);
        __esDecorate(_classThis, null, _hotProducts_decorators, { kind: "method", name: "hotProducts", static: false, private: false, access: { has: obj => "hotProducts" in obj, get: obj => obj.hotProducts }, metadata: _metadata }, null, _instanceExtraInitializers);
        __esDecorate(_classThis, null, _newProducts_decorators, { kind: "method", name: "newProducts", static: false, private: false, access: { has: obj => "newProducts" in obj, get: obj => obj.newProducts }, metadata: _metadata }, null, _instanceExtraInitializers);
        __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
        ProductExtensionShopResolver = _classThis = _classDescriptor.value;
        if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        __runInitializers(_classThis, _classExtraInitializers);
    })();
    return ProductExtensionShopResolver = _classThis;
})();
exports.ProductExtensionShopResolver = ProductExtensionShopResolver;
