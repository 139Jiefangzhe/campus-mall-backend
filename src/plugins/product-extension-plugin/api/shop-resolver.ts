/**
 * 模块名：商品扩展 Shop API Resolver
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 * 描述：实现 Shop API 的 GraphQL 查询 Resolver
 *       为微信小程序端提供商品筛选、搜索、榜单等功能
 *       所有方法允许公开访问（无需登录）
 */

import { Resolver, Query, Args, Context, Int } from '@nestjs/graphql';
import { RequestContext, Ctx, Allow, Permission } from '@vendure/core';
import { ProductExtensionService, ProductListOptions } from '../services/product-extension.service';

// ============================================
// 查询参数类定义
// ============================================

/**
 * 商品列表分页参数
 * 对应 GraphQL 的 ProductListOptions 输入类型
 */
class ProductListOptionsInput {
  /** 跳过的记录数 */
  skip?: number;
  /** 获取的记录数 */
  take?: number;
  /** 排序选项 */
  sort?: {
    field: string;
    direction: 'ASC' | 'DESC';
  };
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
@Resolver()
export class ProductExtensionShopResolver {
  constructor(
    private productExtensionService: ProductExtensionService,
  ) {}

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
  @Query()
  async productsByCategory(
    @Ctx() ctx: RequestContext,
    @Args('categoryId') categoryId: string,
    @Args('options') options?: ProductListOptionsInput,
  ): Promise<{ items: any[]; totalItems: number }> {
    // 转换分页参数
    const listOptions: ProductListOptions = {
      skip: options?.skip ?? 0,
      take: options?.take ?? 20,
      sort: options?.sort,
    };

    // 调用服务层查询
    const result = await this.productExtensionService.findProductsByCategory(
      ctx,
      categoryId,
      listOptions,
    );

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
  @Query()
  async productsByTag(
    @Ctx() ctx: RequestContext,
    @Args('tag') tag: string,
    @Args('options') options?: ProductListOptionsInput,
  ): Promise<{ items: any[]; totalItems: number }> {
    const listOptions: ProductListOptions = {
      skip: options?.skip ?? 0,
      take: options?.take ?? 20,
      sort: options?.sort,
    };

    const result = await this.productExtensionService.findProductsByTag(
      ctx,
      tag,
      listOptions,
    );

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
  @Query()
  async searchProducts(
    @Ctx() ctx: RequestContext,
    @Args('keyword') keyword: string,
    @Args('options') options?: ProductListOptionsInput,
  ): Promise<{ items: any[]; totalItems: number }> {
    const listOptions: ProductListOptions = {
      skip: options?.skip ?? 0,
      take: options?.take ?? 20,
      sort: options?.sort,
    };

    const result = await this.productExtensionService.searchProducts(
      ctx,
      keyword,
      listOptions,
    );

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
  @Query()
  async hotProducts(
    @Ctx() ctx: RequestContext,
    @Args('limit', { type: () => Int, defaultValue: 10 }) limit: number,
  ): Promise<any[]> {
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
  @Query()
  async newProducts(
    @Ctx() ctx: RequestContext,
    @Args('limit', { type: () => Int, defaultValue: 10 }) limit: number,
  ): Promise<any[]> {
    // 限制最大返回数量
    const safeLimit = Math.min(limit, 50);

    return this.productExtensionService.getNewProducts(ctx, safeLimit);
  }
}
