"use strict";
/**
 * 模块名：商品扩展 Admin API Resolver
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 * 描述：实现 Admin API 的 GraphQL Mutation 和 Query Resolver
 *       为管理后台提供商品管理增强功能，包括批量操作、销量统计等
 *       所有 Admin 接口需要相应的权限才能访问
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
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
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __setFunctionName = (this && this.__setFunctionName) || function (f, name, prefix) {
    if (typeof name === "symbol") name = name.description ? "[".concat(name.description, "]") : "";
    return Object.defineProperty(f, "name", { configurable: true, value: prefix ? "".concat(prefix, " ", name) : name });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductExtensionAdminResolver = void 0;
const graphql_1 = require("@nestjs/graphql");
const core_1 = require("@vendure/core");
// ============================================
// Admin API Resolver 类
// ============================================
/**
 * Admin API 商品扩展 Resolver
 *
 * 提供以下管理接口：
 * 查询：
 * 1. productCustomFieldsDetail - 批量获取商品自定义字段详情
 * 2. productCountByTag - 按标签统计商品数量
 * 3. productSalesReport - 商品销量统计报表
 *
 * 变更：
 * 1. batchUpdateProductTags - 批量更新商品标签
 * 2. batchSetNewFlag - 批量设置新品标记
 * 3. updateWeeklySales - 更新商品周销量
 * 4. batchUpdateDeliveryTypes - 批量更新商品配送方式
 *
 * 权限要求：
 * - 读取操作：需要 ReadCatalog 权限
 * - 写入操作：需要 UpdateCatalog 或 SuperAdmin 权限
 */
let ProductExtensionAdminResolver = (() => {
    let _classDecorators = [(0, graphql_1.Resolver)()];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    let _instanceExtraInitializers = [];
    let _productCustomFieldsDetail_decorators;
    let _productCountByTag_decorators;
    let _productSalesReport_decorators;
    let _batchUpdateProductTags_decorators;
    let _batchSetNewFlag_decorators;
    let _updateWeeklySales_decorators;
    let _batchUpdateDeliveryTypes_decorators;
    var ProductExtensionAdminResolver = _classThis = class {
        constructor(productExtensionService) {
            this.productExtensionService = (__runInitializers(this, _instanceExtraInitializers), productExtensionService);
        }
        // ============================================
        // 查询接口
        // ============================================
        /**
         * 批量获取商品自定义字段详情
         *
         * @param productIds - 商品 ID 数组
         * @returns 商品自定义字段详情数组
         *
         * 权限：需要读取商品目录权限
         */
        async productCustomFieldsDetail(ctx, productIds) {
            try {
                // 使用 TypeORM 查询批量获取商品及其自定义字段
                const { getRepository } = await Promise.resolve().then(() => __importStar(require('typeorm')));
                const { Product } = await Promise.resolve().then(() => __importStar(require('@vendure/core')));
                const productRepo = getRepository(Product);
                const products = await productRepo.findByIds(productIds);
                return products.map((product) => ({
                    productId: product.id,
                    productName: product.name,
                    isNew: product.customFields?.isNew ?? false,
                    tags: product.customFields?.tags ?? [],
                    deliveryTypes: product.customFields?.deliveryTypes ?? [],
                    weeklySales: product.customFields?.weeklySales ?? 0,
                    originalPrice: product.customFields?.originalPrice ?? 0,
                }));
            }
            catch (error) {
                throw new core_1.UserInputError(`获取商品自定义字段详情失败: ${error.message}`);
            }
        }
        /**
         * 按标签统计商品数量
         *
         * @returns 各标签的商品数量统计
         *
         * 权限：需要读取商品目录权限
         */
        async productCountByTag(ctx) {
            return this.productExtensionService.getProductCountByTag();
        }
        /**
         * 商品销量统计报表
         *
         * @param startDate - 开始日期
         * @param endDate - 结束日期
         * @returns 销量统计报表数据
         *
         * 权限：需要读取商品目录权限
         */
        async productSalesReport(ctx, startDate, endDate) {
            try {
                const { getRepository } = await Promise.resolve().then(() => __importStar(require('typeorm')));
                const { Product } = await Promise.resolve().then(() => __importStar(require('@vendure/core')));
                const productRepo = getRepository(Product);
                // 获取所有商品及其销量数据
                const products = await productRepo.find();
                // 构建报表数据
                return products.map((product) => ({
                    productId: product.id,
                    productName: product.name,
                    weeklySales: product.customFields?.weeklySales ?? 0,
                    // totalSales 字段：目前与 weeklySales 相同（实际场景中可能需要累加）
                    totalSales: product.customFields?.weeklySales ?? 0,
                    // revenue 字段：使用原价估算（实际场景中应使用订单数据）
                    revenue: (product.customFields?.weeklySales ?? 0) *
                        (product.customFields?.originalPrice ?? 0),
                }));
            }
            catch (error) {
                throw new core_1.UserInputError(`获取销量报表失败: ${error.message}`);
            }
        }
        // ============================================
        // 变更接口（Mutation）
        // ============================================
        /**
         * 批量更新商品标签
         *
         * @param productIds - 商品 ID 数组
         * @param tags - 标签数组
         * @param operation - 操作类型（ADD/REMOVE/REPLACE）
         * @returns 批量操作结果
         *
         * 权限：需要更新商品目录权限
         */
        async batchUpdateProductTags(ctx, productIds, tags, operation) {
            // 参数校验
            if (!productIds || productIds.length === 0) {
                throw new core_1.UserInputError('商品 ID 列表不能为空');
            }
            if (!tags || tags.length === 0) {
                throw new core_1.UserInputError('标签列表不能为空');
            }
            if (!['ADD', 'REMOVE', 'REPLACE'].includes(operation)) {
                throw new core_1.UserInputError('操作类型必须是 ADD、REMOVE 或 REPLACE');
            }
            const result = await this.productExtensionService.batchUpdateTags(productIds, tags, operation);
            return {
                success: result.success,
                affectedCount: result.affectedCount,
                message: `操作完成，成功 ${result.affectedCount} 个，失败 ${result.failedIds?.length ?? 0} 个`,
                failedIds: result.failedIds,
            };
        }
        /**
         * 批量设置新品标记
         *
         * @param productIds - 商品 ID 数组
         * @param isNew - 新品标记值
         * @returns 批量操作结果
         *
         * 权限：需要更新商品目录权限
         */
        async batchSetNewFlag(ctx, productIds, isNew) {
            // 参数校验
            if (!productIds || productIds.length === 0) {
                throw new core_1.UserInputError('商品 ID 列表不能为空');
            }
            const result = await this.productExtensionService.batchSetNewFlag(productIds, isNew);
            return {
                success: result.success,
                affectedCount: result.affectedCount,
                message: `新品标记设置完成，成功 ${result.affectedCount} 个，失败 ${result.failedIds?.length ?? 0} 个`,
                failedIds: result.failedIds,
            };
        }
        /**
         * 更新商品周销量（手动调整）
         *
         * @param productId - 商品 ID
         * @param weeklySales - 新的周销量值
         * @returns 更新后的商品
         *
         * 权限：需要更新商品目录权限
         */
        async updateWeeklySales(ctx, productId, weeklySales) {
            // 参数校验
            if (weeklySales < 0) {
                throw new core_1.UserInputError('周销量不能为负数');
            }
            return this.productExtensionService.updateWeeklySales(productId, weeklySales);
        }
        /**
         * 批量更新商品配送方式
         *
         * @param productIds - 商品 ID 数组
         * @param deliveryTypes - 配送方式数组
         * @returns 批量操作结果
         *
         * 权限：需要更新商品目录权限
         */
        async batchUpdateDeliveryTypes(ctx, productIds, deliveryTypes) {
            // 参数校验
            if (!productIds || productIds.length === 0) {
                throw new core_1.UserInputError('商品 ID 列表不能为空');
            }
            if (!deliveryTypes || deliveryTypes.length === 0) {
                throw new core_1.UserInputError('配送方式列表不能为空');
            }
            // 校验配送方式值
            const validDeliveryTypes = ['logistics', 'pickup', 'home_delivery'];
            const invalidTypes = deliveryTypes.filter((dt) => !validDeliveryTypes.includes(dt));
            if (invalidTypes.length > 0) {
                throw new core_1.UserInputError(`无效的配送方式: ${invalidTypes.join(', ')}。可选值: ${validDeliveryTypes.join(', ')}`);
            }
            try {
                const { getRepository } = await Promise.resolve().then(() => __importStar(require('typeorm')));
                const { Product } = await Promise.resolve().then(() => __importStar(require('@vendure/core')));
                const productRepo = getRepository(Product);
                const failedIds = [];
                let affectedCount = 0;
                for (const productId of productIds) {
                    try {
                        const product = await productRepo.findOne({
                            where: { id: productId },
                        });
                        if (!product) {
                            failedIds.push(productId);
                            continue;
                        }
                        product.customFields = {
                            ...product.customFields,
                            deliveryTypes,
                        };
                        await productRepo.save(product);
                        affectedCount++;
                    }
                    catch (itemError) {
                        failedIds.push(productId);
                    }
                }
                return {
                    success: failedIds.length === 0,
                    affectedCount,
                    message: `配送方式更新完成，成功 ${affectedCount} 个，失败 ${failedIds.length} 个`,
                    failedIds: failedIds.length > 0 ? failedIds : undefined,
                };
            }
            catch (error) {
                throw new core_1.UserInputError(`批量更新配送方式失败: ${error.message}`);
            }
        }
    };
    __setFunctionName(_classThis, "ProductExtensionAdminResolver");
    (() => {
        const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
        _productCustomFieldsDetail_decorators = [(0, graphql_1.Query)(), (0, core_1.Allow)(core_1.Permission.ReadCatalog)];
        _productCountByTag_decorators = [(0, graphql_1.Query)(), (0, core_1.Allow)(core_1.Permission.ReadCatalog)];
        _productSalesReport_decorators = [(0, graphql_1.Query)(), (0, core_1.Allow)(core_1.Permission.ReadCatalog)];
        _batchUpdateProductTags_decorators = [(0, graphql_1.Mutation)(), (0, core_1.Allow)(core_1.Permission.UpdateCatalog)];
        _batchSetNewFlag_decorators = [(0, graphql_1.Mutation)(), (0, core_1.Allow)(core_1.Permission.UpdateCatalog)];
        _updateWeeklySales_decorators = [(0, graphql_1.Mutation)(), (0, core_1.Allow)(core_1.Permission.UpdateCatalog)];
        _batchUpdateDeliveryTypes_decorators = [(0, graphql_1.Mutation)(), (0, core_1.Allow)(core_1.Permission.UpdateCatalog)];
        __esDecorate(_classThis, null, _productCustomFieldsDetail_decorators, { kind: "method", name: "productCustomFieldsDetail", static: false, private: false, access: { has: obj => "productCustomFieldsDetail" in obj, get: obj => obj.productCustomFieldsDetail }, metadata: _metadata }, null, _instanceExtraInitializers);
        __esDecorate(_classThis, null, _productCountByTag_decorators, { kind: "method", name: "productCountByTag", static: false, private: false, access: { has: obj => "productCountByTag" in obj, get: obj => obj.productCountByTag }, metadata: _metadata }, null, _instanceExtraInitializers);
        __esDecorate(_classThis, null, _productSalesReport_decorators, { kind: "method", name: "productSalesReport", static: false, private: false, access: { has: obj => "productSalesReport" in obj, get: obj => obj.productSalesReport }, metadata: _metadata }, null, _instanceExtraInitializers);
        __esDecorate(_classThis, null, _batchUpdateProductTags_decorators, { kind: "method", name: "batchUpdateProductTags", static: false, private: false, access: { has: obj => "batchUpdateProductTags" in obj, get: obj => obj.batchUpdateProductTags }, metadata: _metadata }, null, _instanceExtraInitializers);
        __esDecorate(_classThis, null, _batchSetNewFlag_decorators, { kind: "method", name: "batchSetNewFlag", static: false, private: false, access: { has: obj => "batchSetNewFlag" in obj, get: obj => obj.batchSetNewFlag }, metadata: _metadata }, null, _instanceExtraInitializers);
        __esDecorate(_classThis, null, _updateWeeklySales_decorators, { kind: "method", name: "updateWeeklySales", static: false, private: false, access: { has: obj => "updateWeeklySales" in obj, get: obj => obj.updateWeeklySales }, metadata: _metadata }, null, _instanceExtraInitializers);
        __esDecorate(_classThis, null, _batchUpdateDeliveryTypes_decorators, { kind: "method", name: "batchUpdateDeliveryTypes", static: false, private: false, access: { has: obj => "batchUpdateDeliveryTypes" in obj, get: obj => obj.batchUpdateDeliveryTypes }, metadata: _metadata }, null, _instanceExtraInitializers);
        __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
        ProductExtensionAdminResolver = _classThis = _classDescriptor.value;
        if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        __runInitializers(_classThis, _classExtraInitializers);
    })();
    return ProductExtensionAdminResolver = _classThis;
})();
exports.ProductExtensionAdminResolver = ProductExtensionAdminResolver;
