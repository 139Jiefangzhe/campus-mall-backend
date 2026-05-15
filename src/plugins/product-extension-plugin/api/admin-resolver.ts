/**
 * 模块名：商品扩展 Admin API Resolver
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 * 描述：实现 Admin API 的 GraphQL Mutation 和 Query Resolver
 *       为管理后台提供商品管理增强功能，包括批量操作、销量统计等
 *       所有 Admin 接口需要相应的权限才能访问
 */

import {
  Resolver,
  Query,
  Mutation,
  Args,
  ID,
  Int,
} from '@nestjs/graphql';
import {
  Allow,
  Permission,
  RequestContext,
  Ctx,
  UserInputError,
} from '@vendure/core';
import { ProductExtensionService } from '../services/product-extension.service';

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
@Resolver()
export class ProductExtensionAdminResolver {
  constructor(
    private productExtensionService: ProductExtensionService,
  ) {}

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
  @Query()
  @Allow(Permission.ReadCatalog)
  async productCustomFieldsDetail(
    @Ctx() ctx: RequestContext,
    @Args('productIds', { type: () => [ID] }) productIds: string[],
  ): Promise<any[]> {
    try {
      // 使用 TypeORM 查询批量获取商品及其自定义字段
      const { getRepository } = await import('typeorm');
      const { Product } = await import('@vendure/core');

      const productRepo = getRepository(Product);

      const products = await productRepo.findByIds(productIds);

      return products.map((product: any) => ({
        productId: product.id,
        productName: product.name,
        isNew: (product.customFields?.isNew as boolean) ?? false,
        tags: (product.customFields?.tags as string[]) ?? [],
        deliveryTypes: (product.customFields?.deliveryTypes as string[]) ?? [],
        weeklySales: (product.customFields?.weeklySales as number) ?? 0,
        originalPrice: (product.customFields?.originalPrice as number) ?? 0,
      }));
    } catch (error) {
      throw new UserInputError(
        `获取商品自定义字段详情失败: ${error.message}`,
      );
    }
  }

  /**
   * 按标签统计商品数量
   *
   * @returns 各标签的商品数量统计
   *
   * 权限：需要读取商品目录权限
   */
  @Query()
  @Allow(Permission.ReadCatalog)
  async productCountByTag(
    @Ctx() ctx: RequestContext,
  ): Promise<any[]> {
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
  @Query()
  @Allow(Permission.ReadCatalog)
  async productSalesReport(
    @Ctx() ctx: RequestContext,
    @Args('startDate') startDate: string,
    @Args('endDate') endDate: string,
  ): Promise<any[]> {
    try {
      const { getRepository } = await import('typeorm');
      const { Product } = await import('@vendure/core');

      const productRepo = getRepository(Product);

      // 获取所有商品及其销量数据
      const products = await productRepo.find();

      // 构建报表数据
      return products.map((product: any) => ({
        productId: product.id,
        productName: product.name,
        weeklySales: (product.customFields?.weeklySales as number) ?? 0,
        // totalSales 字段：目前与 weeklySales 相同（实际场景中可能需要累加）
        totalSales: (product.customFields?.weeklySales as number) ?? 0,
        // revenue 字段：使用原价估算（实际场景中应使用订单数据）
        revenue:
          ((product.customFields?.weeklySales as number) ?? 0) *
          (product.customFields?.originalPrice as number ?? 0),
      }));
    } catch (error) {
      throw new UserInputError(
        `获取销量报表失败: ${error.message}`,
      );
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
  @Mutation()
  @Allow(Permission.UpdateCatalog)
  async batchUpdateProductTags(
    @Ctx() ctx: RequestContext,
    @Args('productIds', { type: () => [ID] }) productIds: string[],
    @Args('tags', { type: () => [String] }) tags: string[],
    @Args('operation') operation: 'ADD' | 'REMOVE' | 'REPLACE',
  ): Promise<any> {
    // 参数校验
    if (!productIds || productIds.length === 0) {
      throw new UserInputError('商品 ID 列表不能为空');
    }
    if (!tags || tags.length === 0) {
      throw new UserInputError('标签列表不能为空');
    }
    if (!['ADD', 'REMOVE', 'REPLACE'].includes(operation)) {
      throw new UserInputError('操作类型必须是 ADD、REMOVE 或 REPLACE');
    }

    const result = await this.productExtensionService.batchUpdateTags(
      productIds,
      tags,
      operation,
    );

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
  @Mutation()
  @Allow(Permission.UpdateCatalog)
  async batchSetNewFlag(
    @Ctx() ctx: RequestContext,
    @Args('productIds', { type: () => [ID] }) productIds: string[],
    @Args('isNew') isNew: boolean,
  ): Promise<any> {
    // 参数校验
    if (!productIds || productIds.length === 0) {
      throw new UserInputError('商品 ID 列表不能为空');
    }

    const result = await this.productExtensionService.batchSetNewFlag(
      productIds,
      isNew,
    );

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
  @Mutation()
  @Allow(Permission.UpdateCatalog)
  async updateWeeklySales(
    @Ctx() ctx: RequestContext,
    @Args('productId', { type: () => ID }) productId: string,
    @Args('weeklySales', { type: () => Int }) weeklySales: number,
  ): Promise<any> {
    // 参数校验
    if (weeklySales < 0) {
      throw new UserInputError('周销量不能为负数');
    }

    return this.productExtensionService.updateWeeklySales(
      productId,
      weeklySales,
    );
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
  @Mutation()
  @Allow(Permission.UpdateCatalog)
  async batchUpdateDeliveryTypes(
    @Ctx() ctx: RequestContext,
    @Args('productIds', { type: () => [ID] }) productIds: string[],
    @Args('deliveryTypes', { type: () => [String] }) deliveryTypes: string[],
  ): Promise<any> {
    // 参数校验
    if (!productIds || productIds.length === 0) {
      throw new UserInputError('商品 ID 列表不能为空');
    }
    if (!deliveryTypes || deliveryTypes.length === 0) {
      throw new UserInputError('配送方式列表不能为空');
    }

    // 校验配送方式值
    const validDeliveryTypes = ['logistics', 'pickup', 'home_delivery'];
    const invalidTypes = deliveryTypes.filter(
      (dt) => !validDeliveryTypes.includes(dt),
    );
    if (invalidTypes.length > 0) {
      throw new UserInputError(
        `无效的配送方式: ${invalidTypes.join(', ')}。可选值: ${validDeliveryTypes.join(', ')}`,
      );
    }

    try {
      const { getRepository } = await import('typeorm');
      const { Product } = await import('@vendure/core');

      const productRepo = getRepository(Product);
      const failedIds: string[] = [];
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
        } catch (itemError) {
          failedIds.push(productId);
        }
      }

      return {
        success: failedIds.length === 0,
        affectedCount,
        message: `配送方式更新完成，成功 ${affectedCount} 个，失败 ${failedIds.length} 个`,
        failedIds: failedIds.length > 0 ? failedIds : undefined,
      };
    } catch (error) {
      throw new UserInputError(`批量更新配送方式失败: ${error.message}`);
    }
  }
}
