"use strict";
/**
 * 模块名：商品扩展业务服务
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 * 描述：商品扩展模块的核心业务逻辑服务
 *       提供商品查询、标签管理、销量统计等功能
 *       所有数据库操作通过 TypeORM 实现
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
exports.ProductExtensionService = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@vendure/core");
const core_2 = require("@vendure/core");
const constants_1 = require("../../../common/constants");
// ============================================
// 服务类定义
// ============================================
let ProductExtensionService = (() => {
    let _classDecorators = [(0, common_1.Injectable)()];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    var ProductExtensionService = _classThis = class {
        constructor(connection) {
            this.connection = connection;
            this.logContext = 'ProductExtensionService';
        }
        // ============================================
        // 商品查询方法
        // ============================================
        /**
         * 按分类 ID 查询商品列表
         *
         * @param ctx - Vendure 请求上下文（包含语言等信息）
         * @param categoryId - 分类/集合 ID
         * @param options - 分页和排序选项
         * @returns 分页的商品列表结果
         *
         * 实现逻辑：
         * 1. 通过 Collection 表找到分类关联的商品
         * 2. 使用 TypeORM 查询构建分页结果
         */
        async findProductsByCategory(ctx, categoryId, options = {}) {
            try {
                const productRepo = this.connection.getRepository(core_2.Product);
                const skip = options.skip ?? 0;
                const take = Math.min(options.take ?? constants_1.DEFAULT_PAGE_SIZE, constants_1.MAX_PAGE_SIZE);
                // 构建基础查询：先通过 collection 关联查询商品 ID 列表
                // 然后通过 IN 查询获取完整商品数据
                const queryBuilder = productRepo
                    .createQueryBuilder('product')
                    .leftJoin('product.collections', 'collection')
                    .where('collection.id = :categoryId', { categoryId })
                    .andWhere('product.deletedAt IS NULL')
                    .skip(skip)
                    .take(take);
                // 添加排序
                if (options.sort) {
                    queryBuilder.orderBy(`product.${options.sort.field}`, options.sort.direction);
                }
                else {
                    // 默认按创建时间降序
                    queryBuilder.orderBy('product.createdAt', 'DESC');
                }
                // 获取总数和结果
                const [items, totalItems] = await queryBuilder.getManyAndCount();
                // 翻译商品数据（多语言支持）
                const translatedItems = items.map((item) => (0, core_2.translateDeep)(item, ctx.languageCode));
                core_1.Logger.debug(`按分类查询成功: categoryId=${categoryId}, 总数=${totalItems}`);
                return {
                    items: translatedItems,
                    totalItems,
                };
            }
            catch (error) {
                core_1.Logger.error(`按分类查询商品失败: categoryId=${categoryId}, error=${error.message}`, error.stack);
                throw error;
            }
        }
        /**
         * 按标签查询商品列表
         *
         * @param ctx - Vendure 请求上下文
         * @param tag - 标签值（如 'hot', 'free_shipping' 等）
         * @param options - 分页和排序选项
         * @returns 分页的商品列表结果
         *
         * 实现逻辑：
         * 1. 通过自定义字段 tags 数组进行 JSON 包含查询
         * 2. PostgreSQL 支持 @> 操作符进行 JSON 数组包含查询
         */
        async findProductsByTag(ctx, tag, options = {}) {
            try {
                const productRepo = this.connection.getRepository(core_2.Product);
                const skip = options.skip ?? 0;
                const take = Math.min(options.take ?? constants_1.DEFAULT_PAGE_SIZE, constants_1.MAX_PAGE_SIZE);
                // 使用 PostgreSQL 的 JSON 数组包含操作符查询
                // customFields.tags 存储为 JSON 数组，使用 @> 操作符检查包含关系
                const queryBuilder = productRepo
                    .createQueryBuilder('product')
                    .where(
                // 使用 ::jsonb 转换确保 JSONB 查询
                `product.customFields::jsonb @> :tagFilter`, {
                    tagFilter: JSON.stringify({ tags: [tag] }),
                })
                    .andWhere('product.deletedAt IS NULL')
                    .skip(skip)
                    .take(take)
                    .orderBy('product.createdAt', 'DESC');
                const [items, totalItems] = await queryBuilder.getManyAndCount();
                const translatedItems = items.map((item) => (0, core_2.translateDeep)(item, ctx.languageCode));
                core_1.Logger.debug(`按标签查询成功: tag=${tag}, 总数=${totalItems}`);
                return {
                    items: translatedItems,
                    totalItems,
                };
            }
            catch (error) {
                core_1.Logger.error(`按标签查询商品失败: tag=${tag}, error=${error.message}`, error.stack);
                throw error;
            }
        }
        /**
         * 搜索商品（名称模糊匹配）
         *
         * @param ctx - Vendure 请求上下文
         * @param keyword - 搜索关键字
         * @param options - 分页和排序选项
         * @returns 分页的商品列表结果
         *
         * 实现逻辑：
         * 1. 通过 ProductTranslation 表进行多语言名称模糊匹配
         * 2. 支持跨语言搜索
         */
        async searchProducts(ctx, keyword, options = {}) {
            try {
                const productRepo = this.connection.getRepository(core_2.Product);
                const skip = options.skip ?? 0;
                const take = Math.min(options.take ?? constants_1.DEFAULT_PAGE_SIZE, constants_1.MAX_PAGE_SIZE);
                // 搜索策略：先通过翻译表匹配名称，再关联商品表
                const queryBuilder = productRepo
                    .createQueryBuilder('product')
                    .leftJoinAndSelect('product.translations', 'translation')
                    .where('translation.name LIKE :keyword', {
                    keyword: `%${keyword}%`,
                })
                    .andWhere('product.deletedAt IS NULL')
                    .skip(skip)
                    .take(take)
                    .orderBy('product.createdAt', 'DESC');
                const [items, totalItems] = await queryBuilder.getManyAndCount();
                const translatedItems = items.map((item) => (0, core_2.translateDeep)(item, ctx.languageCode));
                core_1.Logger.debug(`搜索商品成功: keyword=${keyword}, 总数=${totalItems}`);
                return {
                    items: translatedItems,
                    totalItems,
                };
            }
            catch (error) {
                core_1.Logger.error(`搜索商品失败: keyword=${keyword}, error=${error.message}`, error.stack);
                throw error;
            }
        }
        // ============================================
        // 榜单查询方法
        // ============================================
        /**
         * 获取热销商品榜单
         *
         * @param ctx - Vendure 请求上下文
         * @param limit - 返回数量限制（默认10）
         * @returns 热销商品列表（按周销量降序）
         */
        async getHotProducts(ctx, limit = constants_1.DEFAULT_HOT_PRODUCT_LIMIT) {
            try {
                const productRepo = this.connection.getRepository(core_2.Product);
                // 查询策略：按周销量降序排列，取前 N 条
                const queryBuilder = productRepo
                    .createQueryBuilder('product')
                    .where('product.deletedAt IS NULL')
                    .andWhere(
                // 周销量大于0的商品才进入榜单
                `COALESCE((product.customFields::jsonb->>'weeklySales')::int, 0) > 0`)
                    .orderBy(
                // 按周销量降序排列
                `COALESCE((product.customFields::jsonb->>'weeklySales')::int, 0)`, 'DESC')
                    .take(limit);
                const products = await queryBuilder.getMany();
                // 翻译商品数据
                const translatedProducts = products.map((item) => (0, core_2.translateDeep)(item, ctx.languageCode));
                core_1.Logger.debug(`热销榜查询成功: limit=${limit}, 数量=${products.length}`);
                return translatedProducts;
            }
            catch (error) {
                core_1.Logger.error(`热销榜查询失败: limit=${limit}, error=${error.message}`, error.stack);
                throw error;
            }
        }
        /**
         * 获取新品推荐商品列表
         *
         * @param ctx - Vendure 请求上下文
         * @param limit - 返回数量限制（默认10）
         * @returns 新品商品列表（按创建时间降序）
         */
        async getNewProducts(ctx, limit = constants_1.DEFAULT_NEW_PRODUCT_LIMIT) {
            try {
                const productRepo = this.connection.getRepository(core_2.Product);
                // 查询策略：新品标记为 true 的商品，按创建时间降序
                const queryBuilder = productRepo
                    .createQueryBuilder('product')
                    .where('product.deletedAt IS NULL')
                    .andWhere(
                // 通过 JSON 字段查询 isNew = true
                `(product.customFields::jsonb->>'isNew')::boolean = true`)
                    .orderBy('product.createdAt', 'DESC')
                    .take(limit);
                const products = await queryBuilder.getMany();
                const translatedProducts = products.map((item) => (0, core_2.translateDeep)(item, ctx.languageCode));
                core_1.Logger.debug(`新品推荐查询成功: limit=${limit}, 数量=${products.length}`);
                return translatedProducts;
            }
            catch (error) {
                core_1.Logger.error(`新品推荐查询失败: limit=${limit}, error=${error.message}`, error.stack);
                throw error;
            }
        }
        // ============================================
        // Admin 管理方法
        // ============================================
        /**
         * 批量更新商品标签
         *
         * @param productIds - 商品 ID 数组
         * @param tags - 标签数组
         * @param operation - 操作类型（ADD/REMOVE/REPLACE）
         * @returns 操作结果
         */
        async batchUpdateTags(productIds, tags, operation) {
            try {
                const productRepo = this.connection.getRepository(core_2.Product);
                const failedIds = [];
                let affectedCount = 0;
                // 逐个处理商品，确保数据一致性
                for (const productId of productIds) {
                    try {
                        const product = await productRepo.findOne({
                            where: { id: productId },
                        });
                        if (!product) {
                            failedIds.push(productId);
                            continue;
                        }
                        // 获取当前标签（确保是数组）
                        const currentTags = product.customFields?.tags || [];
                        let newTags = [...currentTags];
                        switch (operation) {
                            case 'ADD':
                                // 添加新标签（去重）
                                newTags = [...new Set([...newTags, ...tags])];
                                break;
                            case 'REMOVE':
                                // 移除指定标签
                                newTags = newTags.filter((t) => !tags.includes(t));
                                break;
                            case 'REPLACE':
                                // 完全替换标签
                                newTags = [...tags];
                                break;
                        }
                        // 更新商品标签
                        product.customFields = {
                            ...product.customFields,
                            tags: newTags,
                        };
                        await productRepo.save(product);
                        affectedCount++;
                    }
                    catch (itemError) {
                        core_1.Logger.warn(`更新商品标签失败: productId=${productId}`);
                        failedIds.push(productId);
                    }
                }
                core_1.Logger.info(`批量更新标签完成: 操作=${operation}, 成功=${affectedCount}, 失败=${failedIds.length}`);
                return {
                    success: failedIds.length === 0,
                    affectedCount,
                    failedIds: failedIds.length > 0 ? failedIds : undefined,
                };
            }
            catch (error) {
                core_1.Logger.error(`批量更新标签失败: error=${error.message}`, error.stack);
                throw error;
            }
        }
        /**
         * 批量设置新品标记
         *
         * @param productIds - 商品 ID 数组
         * @param isNew - 新品标记值
         * @returns 操作结果
         */
        async batchSetNewFlag(productIds, isNew) {
            try {
                const productRepo = this.connection.getRepository(core_2.Product);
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
                            isNew,
                        };
                        await productRepo.save(product);
                        affectedCount++;
                    }
                    catch (itemError) {
                        core_1.Logger.warn(`设置新品标记失败: productId=${productId}`);
                        failedIds.push(productId);
                    }
                }
                core_1.Logger.info(`批量设置新品标记完成: isNew=${isNew}, 成功=${affectedCount}, 失败=${failedIds.length}`);
                return {
                    success: failedIds.length === 0,
                    affectedCount,
                    failedIds: failedIds.length > 0 ? failedIds : undefined,
                };
            }
            catch (error) {
                core_1.Logger.error(`批量设置新品标记失败: error=${error.message}`, error.stack);
                throw error;
            }
        }
        /**
         * 更新商品周销量
         *
         * @param productId - 商品 ID
         * @param weeklySales - 新的周销量值
         * @returns 更新后的商品
         */
        async updateWeeklySales(productId, weeklySales) {
            try {
                const productRepo = this.connection.getRepository(core_2.Product);
                const product = await productRepo.findOne({
                    where: { id: productId },
                });
                if (!product) {
                    throw new Error(`商品不存在: productId=${productId}`);
                }
                product.customFields = {
                    ...product.customFields,
                    weeklySales,
                };
                const updatedProduct = await productRepo.save(product);
                core_1.Logger.info(`更新周销量成功: productId=${productId}, weeklySales=${weeklySales}`);
                return updatedProduct;
            }
            catch (error) {
                core_1.Logger.error(`更新周销量失败: productId=${productId}, error=${error.message}`, error.stack);
                throw error;
            }
        }
        /**
         * 按标签统计商品数量
         *
         * @returns 各标签的商品数量统计
         */
        async getProductCountByTag() {
            try {
                const productRepo = this.connection.getRepository(core_2.Product);
                // 获取所有商品
                const products = await productRepo.find({
                    where: { deletedAt: undefined },
                });
                // 统计各标签的商品数量
                const tagCountMap = new Map();
                for (const product of products) {
                    const tags = product.customFields?.tags || [];
                    for (const tag of tags) {
                        tagCountMap.set(tag, (tagCountMap.get(tag) || 0) + 1);
                    }
                }
                // 转换为结果数组
                const result = Array.from(tagCountMap.entries()).map(([tag, count]) => ({
                    tag,
                    count,
                    label: this.getTagLabel(tag),
                }));
                core_1.Logger.debug(`标签统计完成: 共 ${result.length} 个标签`);
                return result;
            }
            catch (error) {
                core_1.Logger.error(`标签统计失败: error=${error.message}`, error.stack);
                throw error;
            }
        }
        // ============================================
        // 辅助方法
        // ============================================
        /**
         * 获取标签的中文显示名称
         *
         * @param tag - 标签值
         * @returns 中文标签名
         */
        getTagLabel(tag) {
            const labelMap = {
                free_shipping: '包邮',
                hot: '热销',
                special: '特价',
                new: '新品',
                good_review: '好评',
                discount: '满减',
            };
            return labelMap[tag] || tag;
        }
    };
    __setFunctionName(_classThis, "ProductExtensionService");
    (() => {
        const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
        __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
        ProductExtensionService = _classThis = _classDescriptor.value;
        if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        __runInitializers(_classThis, _classExtraInitializers);
    })();
    return ProductExtensionService = _classThis;
})();
exports.ProductExtensionService = ProductExtensionService;
