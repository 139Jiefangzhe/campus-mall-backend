/**
 * 模块名：商品扩展业务服务
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 * 描述：商品扩展模块的核心业务逻辑服务
 *       提供商品查询、标签管理、销量统计等功能
 *       所有数据库操作通过 TypeORM 实现
 */

import { Injectable } from '@nestjs/common';
import { Logger } from '@vendure/core';
import { InjectConnection } from '@nestjs/typeorm';
import {
  Connection,
  Repository,
  Like,
  In,
  MoreThan,
  LessThan,
  Between,
  FindManyOptions,
  FindOptionsWhere,
} from 'typeorm';
import {
  Product,
  ProductVariant,
  Collection,
  Translatable,
  Translation,
  ListQueryBuilder,
  RequestContext,
  ID,
  TransactionalConnection,
  translateDeep,
} from '@vendure/core';
import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  DEFAULT_HOT_PRODUCT_LIMIT,
  DEFAULT_NEW_PRODUCT_LIMIT,
  TAG_HOT,
  TAG_NEW,
} from '../../../common/constants';

// ============================================
// 查询选项接口定义
// ============================================

/** 商品列表查询选项 */
export interface ProductListOptions {
  /** 跳过的记录数（分页偏移） */
  skip?: number;
  /** 获取的记录数（分页大小） */
  take?: number;
  /** 排序字段和方向 */
  sort?: {
    field: string;
    direction: 'ASC' | 'DESC';
  };
}

/** 商品筛选条件 */
export interface ProductFilterOptions {
  /** 分类ID */
  categoryId?: ID;
  /** 标签 */
  tag?: string;
  /** 搜索关键字 */
  keyword?: string;
  /** 最低价格 */
  minPrice?: number;
  /** 最高价格 */
  maxPrice?: number;
  /** 是否仅新品 */
  onlyNew?: boolean;
  /** 配送方式 */
  deliveryType?: string;
}

// ============================================
// 分页结果接口
// ============================================

/** 商品列表分页结果 */
export interface ProductListResult {
  /** 商品列表 */
  items: Product[];
  /** 总记录数 */
  totalItems: number;
}

// ============================================
// 标签统计接口
// ============================================

/** 标签统计结果项 */
export interface TagCountResult {
  /** 标签值 */
  tag: string;
  /** 商品数量 */
  count: number;
  /** 中文标签名 */
  label: string;
}

// ============================================
// 服务类定义
// ============================================

@Injectable()
export class ProductExtensionService {
  private readonly logContext = 'ProductExtensionService';

  constructor(
    @InjectConnection()
    private connection: Connection,
  ) {}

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
  async findProductsByCategory(
    ctx: RequestContext,
    categoryId: ID,
    options: ProductListOptions = {},
  ): Promise<ProductListResult> {
    try {
      const productRepo = this.connection.getRepository(Product);
      const skip = options.skip ?? 0;
      const take = Math.min(options.take ?? DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);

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
        queryBuilder.orderBy(
          `product.${options.sort.field}`,
          options.sort.direction,
        );
      } else {
        // 默认按创建时间降序
        queryBuilder.orderBy('product.createdAt', 'DESC');
      }

      // 获取总数和结果
      const [items, totalItems] = await queryBuilder.getManyAndCount();

      // 翻译商品数据（多语言支持）
      const translatedItems = items.map((item) =>
        translateDeep(item, ctx.languageCode),
      );

      Logger.debug(
        `按分类查询成功: categoryId=${categoryId}, 总数=${totalItems}`,
      );

      return {
        items: translatedItems,
        totalItems,
      };
    } catch (error) {
      Logger.error(
        `按分类查询商品失败: categoryId=${categoryId}, error=${error.message}`,
        error.stack,
      );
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
  async findProductsByTag(
    ctx: RequestContext,
    tag: string,
    options: ProductListOptions = {},
  ): Promise<ProductListResult> {
    try {
      const productRepo = this.connection.getRepository(Product);
      const skip = options.skip ?? 0;
      const take = Math.min(options.take ?? DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);

      // 使用 PostgreSQL 的 JSON 数组包含操作符查询
      // customFields.tags 存储为 JSON 数组，使用 @> 操作符检查包含关系
      const queryBuilder = productRepo
        .createQueryBuilder('product')
        .where(
          // 使用 ::jsonb 转换确保 JSONB 查询
          `product.customFields::jsonb @> :tagFilter`,
          {
            tagFilter: JSON.stringify({ tags: [tag] }),
          },
        )
        .andWhere('product.deletedAt IS NULL')
        .skip(skip)
        .take(take)
        .orderBy('product.createdAt', 'DESC');

      const [items, totalItems] = await queryBuilder.getManyAndCount();

      const translatedItems = items.map((item) =>
        translateDeep(item, ctx.languageCode),
      );

      Logger.debug(`按标签查询成功: tag=${tag}, 总数=${totalItems}`);

      return {
        items: translatedItems,
        totalItems,
      };
    } catch (error) {
      Logger.error(
        `按标签查询商品失败: tag=${tag}, error=${error.message}`,
        error.stack,
      );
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
  async searchProducts(
    ctx: RequestContext,
    keyword: string,
    options: ProductListOptions = {},
  ): Promise<ProductListResult> {
    try {
      const productRepo = this.connection.getRepository(Product);
      const skip = options.skip ?? 0;
      const take = Math.min(options.take ?? DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);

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

      const [items, totalItems] =
        await queryBuilder.getManyAndCount();

      const translatedItems = items.map((item) =>
        translateDeep(item, ctx.languageCode),
      );

      Logger.debug(`搜索商品成功: keyword=${keyword}, 总数=${totalItems}`);

      return {
        items: translatedItems,
        totalItems,
      };
    } catch (error) {
      Logger.error(
        `搜索商品失败: keyword=${keyword}, error=${error.message}`,
        error.stack,
      );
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
  async getHotProducts(
    ctx: RequestContext,
    limit: number = DEFAULT_HOT_PRODUCT_LIMIT,
  ): Promise<Product[]> {
    try {
      const productRepo = this.connection.getRepository(Product);

      // 查询策略：按周销量降序排列，取前 N 条
      const queryBuilder = productRepo
        .createQueryBuilder('product')
        .where('product.deletedAt IS NULL')
        .andWhere(
          // 周销量大于0的商品才进入榜单
          `COALESCE((product.customFields::jsonb->>'weeklySales')::int, 0) > 0`,
        )
        .orderBy(
          // 按周销量降序排列
          `COALESCE((product.customFields::jsonb->>'weeklySales')::int, 0)`,
          'DESC',
        )
        .take(limit);

      const products = await queryBuilder.getMany();

      // 翻译商品数据
      const translatedProducts = products.map((item) =>
        translateDeep(item, ctx.languageCode),
      );

      Logger.debug(`热销榜查询成功: limit=${limit}, 数量=${products.length}`);

      return translatedProducts;
    } catch (error) {
      Logger.error(
        `热销榜查询失败: limit=${limit}, error=${error.message}`,
        error.stack,
      );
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
  async getNewProducts(
    ctx: RequestContext,
    limit: number = DEFAULT_NEW_PRODUCT_LIMIT,
  ): Promise<Product[]> {
    try {
      const productRepo = this.connection.getRepository(Product);

      // 查询策略：新品标记为 true 的商品，按创建时间降序
      const queryBuilder = productRepo
        .createQueryBuilder('product')
        .where('product.deletedAt IS NULL')
        .andWhere(
          // 通过 JSON 字段查询 isNew = true
          `(product.customFields::jsonb->>'isNew')::boolean = true`,
        )
        .orderBy('product.createdAt', 'DESC')
        .take(limit);

      const products = await queryBuilder.getMany();

      const translatedProducts = products.map((item) =>
        translateDeep(item, ctx.languageCode),
      );

      Logger.debug(`新品推荐查询成功: limit=${limit}, 数量=${products.length}`);

      return translatedProducts;
    } catch (error) {
      Logger.error(
        `新品推荐查询失败: limit=${limit}, error=${error.message}`,
        error.stack,
      );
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
  async batchUpdateTags(
    productIds: ID[],
    tags: string[],
    operation: 'ADD' | 'REMOVE' | 'REPLACE',
  ): Promise<{ success: boolean; affectedCount: number; failedIds?: ID[] }> {
    try {
      const productRepo = this.connection.getRepository(Product);
      const failedIds: ID[] = [];
      let affectedCount = 0;

      // 逐个处理商品，确保数据一致性
      for (const productId of productIds) {
        try {
          const product = await productRepo.findOne({
            where: { id: productId as string },
          });

          if (!product) {
            failedIds.push(productId);
            continue;
          }

          // 获取当前标签（确保是数组）
          const currentTags = (product.customFields?.tags as string[]) || [];
          let newTags: string[] = [...currentTags];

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
        } catch (itemError) {
          Logger.warn(`更新商品标签失败: productId=${productId}`);
          failedIds.push(productId);
        }
      }

      Logger.info(
        `批量更新标签完成: 操作=${operation}, 成功=${affectedCount}, 失败=${failedIds.length}`,
      );

      return {
        success: failedIds.length === 0,
        affectedCount,
        failedIds: failedIds.length > 0 ? failedIds : undefined,
      };
    } catch (error) {
      Logger.error(
        `批量更新标签失败: error=${error.message}`,
        error.stack,
      );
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
  async batchSetNewFlag(
    productIds: ID[],
    isNew: boolean,
  ): Promise<{ success: boolean; affectedCount: number; failedIds?: ID[] }> {
    try {
      const productRepo = this.connection.getRepository(Product);
      const failedIds: ID[] = [];
      let affectedCount = 0;

      for (const productId of productIds) {
        try {
          const product = await productRepo.findOne({
            where: { id: productId as string },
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
        } catch (itemError) {
          Logger.warn(`设置新品标记失败: productId=${productId}`);
          failedIds.push(productId);
        }
      }

      Logger.info(
        `批量设置新品标记完成: isNew=${isNew}, 成功=${affectedCount}, 失败=${failedIds.length}`,
      );

      return {
        success: failedIds.length === 0,
        affectedCount,
        failedIds: failedIds.length > 0 ? failedIds : undefined,
      };
    } catch (error) {
      Logger.error(
        `批量设置新品标记失败: error=${error.message}`,
        error.stack,
      );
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
  async updateWeeklySales(
    productId: ID,
    weeklySales: number,
  ): Promise<Product> {
    try {
      const productRepo = this.connection.getRepository(Product);

      const product = await productRepo.findOne({
        where: { id: productId as string },
      });

      if (!product) {
        throw new Error(`商品不存在: productId=${productId}`);
      }

      product.customFields = {
        ...product.customFields,
        weeklySales,
      };

      const updatedProduct = await productRepo.save(product);

      Logger.info(`更新周销量成功: productId=${productId}, weeklySales=${weeklySales}`);

      return updatedProduct;
    } catch (error) {
      Logger.error(
        `更新周销量失败: productId=${productId}, error=${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * 按标签统计商品数量
   *
   * @returns 各标签的商品数量统计
   */
  async getProductCountByTag(): Promise<TagCountResult[]> {
    try {
      const productRepo = this.connection.getRepository(Product);

      // 获取所有商品
      const products = await productRepo.find({
        where: { deletedAt: undefined },
      });

      // 统计各标签的商品数量
      const tagCountMap = new Map<string, number>();

      for (const product of products) {
        const tags = (product.customFields?.tags as string[]) || [];
        for (const tag of tags) {
          tagCountMap.set(tag, (tagCountMap.get(tag) || 0) + 1);
        }
      }

      // 转换为结果数组
      const result: TagCountResult[] = Array.from(tagCountMap.entries()).map(
        ([tag, count]) => ({
          tag,
          count,
          label: this.getTagLabel(tag),
        }),
      );

      Logger.debug(`标签统计完成: 共 ${result.length} 个标签`);

      return result;
    } catch (error) {
      Logger.error(
        `标签统计失败: error=${error.message}`,
        error.stack,
      );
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
  private getTagLabel(tag: string): string {
    const labelMap: Record<string, string> = {
      free_shipping: '包邮',
      hot: '热销',
      special: '特价',
      new: '新品',
      good_review: '好评',
      discount: '满减',
    };
    return labelMap[tag] || tag;
  }
}
