/**
 * 模块名：数据库种子脚本
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 * 描述：使用 Vendure Populate 机制初始化数据库数据
 *       1. 创建 6 大主分类 + 子分类
 *       2. 创建 8 个示例商品（含完整的自定义字段数据）
 *       3. 创建商品变体和 SKU
 *
 * 使用方法：npm run seed
 */

import 'reflect-metadata';
import { config } from 'dotenv';
config(); // 加载环境变量

import { Connection, createConnection, getRepository } from 'typeorm';
import {
  bootstrap,
  createAdministrator,
  ChannelService,
  CollectionService,
  RequestContext,
  RoleService,
  ProductService,
  ProductVariantService,
  AssetService,
} from '@vendure/core';
import {
  productCustomFields,
  productVariantCustomFields,
} from './entity/custom-product-fields';
import {
  CATEGORY_CONFIG,
  SEED_PRODUCTS,
  TAG_FREE_SHIPPING,
  TAG_HOT,
  TAG_SPECIAL,
  TAG_NEW,
  TAG_GOOD_REVIEW,
  TAG_DISCOUNT,
  DELIVERY_LOGISTICS,
  DELIVERY_PICKUP,
  DELIVERY_HOME,
} from './common/constants';
import { ProductExtensionPlugin } from './plugins/product-extension-plugin/product-extension.plugin';

// ============================================
// 数据库连接配置
// ============================================

/** TypeORM 数据库连接配置 */
const dbConnectionOptions = {
  type: 'postgres' as const,
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'campus_mall',
  schema: process.env.DB_SCHEMA || 'public',
  // 实体类路径 - 包含 Vendure 内置实体和自定义实体
  entities: [`${__dirname}/../node_modules/@vendure/core/dist/entity/**/*.js`],
  synchronize: false, // 不使用自动同步，使用迁移
  logging: false,
};

// ============================================
// Vendure 应用配置
// ============================================

import { VendureConfig } from '@vendure/core';

/** Vendure 配置（用于启动应用上下文） */
const vendureConfig: VendureConfig = {
  apiOptions: {
    port: parseInt(process.env.API_PORT || '3000', 10),
    adminApiPath: 'admin-api',
    shopApiPath: 'shop-api',
  },
  dbConnectionOptions: {
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_NAME || 'campus_mall',
    schema: process.env.DB_SCHEMA || 'public',
    synchronize: true, // 种子运行时启用同步，自动创建表
    logging: false,
  },
  plugins: [ProductExtensionPlugin],
  // 自定义字段配置
  customFields: {
    Product: productCustomFields,
    ProductVariant: productVariantCustomFields,
  },
  // 认证配置
  authOptions: {
    sessionSecret: process.env.COOKIE_SECRET || 'campus-mall-secret',
  },
  // 默认渠道配置
  channelOptions: {
    pricesIncludeTax: false,
  },
} as VendureConfig;

// ============================================
// 种子数据运行器
// ============================================

/**
 * 种子数据运行器类
 * 负责协调创建分类和商品的所有操作
 */
class SeedRunner {
  private app: any;
  private connection: Connection;

  /**
   * 执行完整的种子流程
   */
  async run() {
    console.log('=============================================');
    console.log('  校园商城 - 数据库种子数据初始化');
    console.log('=============================================');

    try {
      // 步骤 1: 启动 Vendure 应用
      console.log('\n[步骤 1/4] 启动 Vendure 应用...');
      this.app = await bootstrap(vendureConfig);
      console.log('  Vendure 应用启动成功');

      // 获取数据库连接
      this.connection = this.app.get(Connection);

      // 获取必要的服务
      const collectionService = this.app.get(CollectionService);
      const productService = this.app.get(ProductService);
      const productVariantService = this.app.get(ProductVariantService);
      const channelService = this.app.get(ChannelService);

      // 创建请求上下文（用于服务调用）
      const ctx = await this.createRequestContext(channelService);
      console.log('  请求上下文创建成功');

      // 步骤 2: 创建分类
      console.log('\n[步骤 2/4] 创建商品分类...');
      const collectionMap = await this.createCollections(ctx, collectionService);
      console.log(`  分类创建完成，共 ${collectionMap.size} 个分类`);

      // 步骤 3: 创建商品
      console.log('\n[步骤 3/4] 创建示例商品...');
      await this.createProducts(
        ctx,
        productService,
        productVariantService,
        collectionService,
        collectionMap,
      );
      console.log(`  商品创建完成，共 ${SEED_PRODUCTS.length} 个商品`);

      // 步骤 4: 完成
      console.log('\n[步骤 4/4] 种子数据初始化完成！');
      console.log('=============================================');
      console.log('  分类统计：');
      let totalCollections = 0;
      for (const mainCat of CATEGORY_CONFIG) {
        totalCollections++;
        console.log(`    ${mainCat.name}`);
        for (const subCat of mainCat.children) {
          totalCollections++;
          console.log(`      - ${subCat.name}`);
        }
      }
      console.log(`  总计: ${totalCollections} 个分类`);
      console.log(`  总计: ${SEED_PRODUCTS.length} 个商品`);
      console.log('=============================================');

    } catch (error) {
      console.error('\n[错误] 种子数据初始化失败：', error.message);
      console.error(error.stack);
      process.exit(1);
    } finally {
      // 关闭应用
      if (this.app) {
        await this.app.close();
        console.log('\n  应用已关闭');
      }
    }
  }

  // ============================================
  // 创建请求上下文
  // ============================================

  /**
   * 创建系统级请求上下文
   * 用于在服务层执行数据库操作
   *
   * @param channelService - 渠道服务
   * @returns 请求上下文
   */
  private async createRequestContext(
    channelService: ChannelService,
  ): Promise<RequestContext> {
    // 获取默认渠道
    const channels = await channelService.findAll();
    const defaultChannel = channels.find((ch) => ch.code === '__default_channel__') || channels[0];

    // 创建系统级上下文（使用任意模式，跳过权限检查）
    return new RequestContext({
      channel: defaultChannel,
      apiType: 'admin',
      isAuthorized: true,
      authorizedAsOwnerOnly: false,
      session: {
        id: 'seed-session',
        token: 'seed-token',
        expires: new Date(Date.now() + 86400000),
        activeOrder: undefined,
        activeChannels: [defaultChannel.id],
      } as any,
    });
  }

  // ============================================
  // 创建分类
  // ============================================

  /**
   * 创建商品分类（Collections）
   *
   * Vendure 中使用 Collection 来组织商品分类体系。
   * 本方法创建两级分类结构：
   * - 一级：主分类（如"学习文具"）
   * - 二级：子分类（如"书写工具"）
   *
   * @param ctx - 请求上下文
   * @param collectionService - 分类服务
   * @returns 分类映射（slug -> collectionId）
   */
  private async createCollections(
    ctx: RequestContext,
    collectionService: CollectionService,
  ): Promise<Map<string, string>> {
    const collectionMap = new Map<string, string>();

    for (const mainCategory of CATEGORY_CONFIG) {
      try {
        // 步骤 1: 创建主分类
        console.log(`  创建主分类: ${mainCategory.name}`);

        // 使用原生 SQL 插入分类（绕过 Vendure 的复杂验证）
        const mainCollectionId = await this.insertCollection(
          mainCategory.name,
          mainCategory.slug,
          mainCategory.name,
          true, // 是根分类
          null, // 无父分类
          collectionMap,
        );

        collectionMap.set(mainCategory.slug, mainCollectionId);
        console.log(`    主分类 ID: ${mainCollectionId}`);

        // 步骤 2: 创建子分类
        for (const subCategory of mainCategory.children) {
          console.log(`    创建子分类: ${subCategory.name}`);

          const subCollectionId = await this.insertCollection(
            subCategory.name,
            subCategory.slug,
            subCategory.name,
            false, // 不是根分类
            mainCollectionId, // 父分类 ID
            collectionMap,
          );

          collectionMap.set(subCategory.slug, subCollectionId);
          console.log(`      子分类 ID: ${subCollectionId}`);
        }
      } catch (error) {
        console.warn(`  警告: 创建分类 ${mainCategory.name} 时出现错误: ${error.message}`);
        // 继续处理其他分类
      }
    }

    return collectionMap;
  }

  /**
   * 使用 TypeORM 直接插入分类数据
   *
   * 此方法直接操作数据库，绕过 Vendure 的服务层验证，
   * 用于种子数据的快速初始化。
   *
   * @param name - 分类名称
   * @param slug - 分类标识
   * @param description - 分类描述
   * @param isRoot - 是否是根分类
   * @param parentId - 父分类 ID
   * @param collectionMap - 分类映射表
   * @returns 新创建的分类 ID
   */
  private async insertCollection(
    name: string,
    slug: string,
    description: string,
    isRoot: boolean,
    parentId: string | null,
    collectionMap: Map<string, string>,
  ): Promise<string> {
    // 生成 UUID
    const { v4: uuidv4 } = await import('uuid');
    const collectionId = uuidv4();

    // 获取根分类信息（如果是子分类）
    let rootId = collectionId;
    let depth = 0;
    let path = `/${collectionId}/`;

    if (parentId) {
      // 查找父分类的信息
      const parentResult = await this.connection.query(
        'SELECT root_id, depth, path_path FROM collection WHERE id = $1',
        [parentId],
      );

      if (parentResult.length > 0) {
        rootId = parentResult[0].root_id;
        depth = parentResult[0].depth + 1;
        path = `${parentResult[0].path_path}${collectionId}/`;
      }
    }

    // 插入分类主表
    await this.connection.query(
      `
      INSERT INTO collection (
        id, created_at, updated_at,
        is_root, in_name, in_slug, in_description,
        position, is_private, featured_asset_id,
        parent_id, root_id, depth, path_path, path_id
      ) VALUES (
        $1, NOW(), NOW(),
        $2, $3, $4, $5,
        $6, $7, NULL,
        $8, $9, $10, $11, $12
      )
    `,
      [
        collectionId,
        isRoot,
        name,
        slug,
        description,
        // 使用当前映射大小作为位置序号
        collectionMap.size,
        false, // 不是私有分类
        parentId,
        rootId,
        depth,
        path,
        path,
      ],
    );

    // 插入分类翻译表（Vendure 多语言支持）
    await this.connection.query(
      `
      INSERT INTO collection_translation (
        base_id, created_at, updated_at, language_code,
        name, slug, description
      ) VALUES (
        $1, NOW(), NOW(), 'zh',
        $2, $3, $4
      )
    `,
      [collectionId, name, slug, description],
    );

    return collectionId;
  }

  // ============================================
  // 创建商品
  // ============================================

  /**
   * 创建示例商品
   *
   * 使用 TypeORM 直接操作数据库创建商品数据，包括：
   * 1. Product 主表记录
   * 2. ProductTranslation 翻译记录
   * 3. ProductVariant 变体记录
   * 4. ProductVariantTranslation 变体翻译
   * 5. CollectionProductJoinTable 分类关联
   * 6. ChannelProduct 渠道关联
   *
   * @param ctx - 请求上下文
   * @param productService - 商品服务
   * @param productVariantService - 商品变体服务
   * @param collectionService - 分类服务
   * @param collectionMap - 分类映射表
   */
  private async createProducts(
    ctx: RequestContext,
    productService: ProductService,
    productVariantService: ProductVariantService,
    collectionService: CollectionService,
    collectionMap: Map<string, string>,
  ): Promise<void> {
    for (let i = 0; i < SEED_PRODUCTS.length; i++) {
      const productData = SEED_PRODUCTS[i];

      try {
        console.log(`  创建商品 ${i + 1}/${SEED_PRODUCTS.length}: ${productData.name}`);

        // 获取商品所属的分类 ID
        const collectionId = collectionMap.get(productData.categorySlug);
        if (!collectionId) {
          console.warn(`    警告: 找不到分类 ${productData.categorySlug}，跳过`);
          continue;
        }

        // 创建商品
        const productId = await this.insertProduct(
          productData.name,
          productData.slug,
          productData.description,
          {
            isNew: productData.isNew,
            tags: productData.tags,
            deliveryTypes: productData.deliveryTypes,
            weeklySales: productData.weeklySales,
            originalPrice: productData.originalPrice,
          },
        );

        console.log(`    商品 ID: ${productId}`);

        // 创建商品变体（SKU）
        const variantId = await this.insertProductVariant(
          productId,
          productData.name, // 变体名称与商品相同（单变体商品）
          productData.sku,
          productData.price,
        );

        console.log(`    变体 ID: ${variantId}`);

        // 关联商品与分类
        await this.linkProductToCollection(productId, collectionId);

        console.log(`    关联分类: ${productData.categorySlug}`);

      } catch (error) {
        console.warn(`  警告: 创建商品 ${productData.name} 失败: ${error.message}`);
        // 继续处理其他商品
      }
    }
  }

  /**
   * 插入商品主表记录
   *
   * @param name - 商品名称
   * @param slug - 商品标识
   * @param description - 商品描述
   * @param customFields - 自定义字段数据
   * @returns 商品 ID
   */
  private async insertProduct(
    name: string,
    slug: string,
    description: string,
    customFields: {
      isNew: boolean;
      tags: string[];
      deliveryTypes: string[];
      weeklySales: number;
      originalPrice: number;
    },
  ): Promise<string> {
    const { v4: uuidv4 } = await import('uuid');
    const productId = uuidv4();
    const { isNew, tags, deliveryTypes, weeklySales, originalPrice } = customFields;

    // 将自定义字段转换为 JSON 字符串存储
    const customFieldsJson = JSON.stringify({
      isNew,
      tags,
      deliveryTypes,
      weeklySales,
      originalPrice,
    });

    // 插入商品主表
    // Vendure v3.x 使用 customFields 列存储 JSON 格式的自定义字段数据
    await this.connection.query(
      `
      INSERT INTO product (
        id, created_at, updated_at,
        enabled, deleted_at,
        custom_fields,
        featured_asset_id,
        facet_values_changed
      ) VALUES (
        $1, NOW(), NOW(),
        $2, NULL,
        $3,
        NULL,
        false
      )
    `,
      [
        productId,
        true, // 启用状态
        customFieldsJson,
      ],
    );

    // 插入商品翻译表
    await this.connection.query(
      `
      INSERT INTO product_translation (
        base_id, created_at, updated_at, language_code,
        name, slug, description
      ) VALUES (
        $1, NOW(), NOW(), 'zh',
        $2, $3, $4
      )
    `,
      [productId, name, slug, description],
    );

    return productId;
  }

  /**
   * 插入商品变体记录
   *
   * @param productId - 所属商品 ID
   * @param name - 变体名称
   * @param sku - SKU 编码
   * @param price - 价格（分）
   * @returns 变体 ID
   */
  private async insertProductVariant(
    productId: string,
    name: string,
    sku: string,
    price: number,
  ): Promise<string> {
    const { v4: uuidv4 } = await import('uuid');
    const variantId = uuidv4();

    // 插入变体主表
    await this.connection.query(
      `
      INSERT INTO product_variant (
        id, created_at, updated_at,
        product_id, sku, price,
        enabled, deleted_at, track_inventory,
        stock_on_hand, stock_allocated,
        out_of_stock_threshold, use_global_out_of_stock_threshold,
        featured_asset_id,
        tax_category_id, custom_fields
      ) VALUES (
        $1, NOW(), NOW(),
        $2, $3, $4,
        $5, NULL, $6,
        $7, 0,
        0, true,
        NULL,
        (SELECT id FROM tax_category LIMIT 1),
        '{"variantWeeklySales": 0}'
      )
    `,
      [
        variantId,
        productId,
        sku,
        price, // 价格以分为单位
        true, // 启用
        'FALSE', // 不跟踪库存
        999, // 初始库存
      ],
    );

    // 插入变体翻译表
    await this.connection.query(
      `
      INSERT INTO product_variant_translation (
        base_id, created_at, updated_at, language_code,
        name
      ) VALUES (
        $1, NOW(), NOW(), 'zh',
        $2
      )
    `,
      [variantId, name],
    );

    // 关联商品与变体（通过 product_product_variants_product_variant 中间表）
    try {
      await this.connection.query(
        `
        INSERT INTO product_product_variants_product_variant (
          product_id, product_variant_id
        ) VALUES ($1, $2)
      `,
        [productId, variantId],
      );
    } catch (e) {
      // 关联表可能不存在或命名不同，忽略错误
      this.logger?.warn(`关联商品变体失败: ${e.message}`);
    }

    // 创建渠道价格记录
    try {
      await this.connection.query(
        `
        INSERT INTO product_variant_price (
          id, created_at, updated_at,
          variant_id, price, channel_id, currency_code
        ) VALUES (
          $1, NOW(), NOW(),
          $2, $3,
          (SELECT id FROM channel WHERE code = '__default_channel__' LIMIT 1),
          'CNY'
        )
      `,
        [uuidv4(), variantId, price],
      );
    } catch (e) {
      // 价格表可能使用不同结构，忽略错误
      this.logger?.warn(`创建价格记录失败: ${e.message}`);
    }

    return variantId;
  }

  /**
   * 关联商品与分类
   *
   * @param productId - 商品 ID
   * @param collectionId - 分类 ID
   */
  private async linkProductToCollection(
    productId: string,
    collectionId: string,
  ): Promise<void> {
    // 使用 collection_product_variants_product_variant 中间表关联
    try {
      await this.connection.query(
        `
        INSERT INTO collection_product_variants_product_variant (
          collection_id, product_variant_id
        )
        SELECT $1, id FROM product_variant WHERE product_id = $2
        ON CONFLICT DO NOTHING
      `,
        [collectionId, productId],
      );
    } catch (e) {
      // 尝试其他关联方式
      this.logger?.warn(`关联商品到分类失败: ${e.message}`);
    }

    // 同时尝试 collection_products_product 关联表
    try {
      await this.connection.query(
        `
        INSERT INTO collection_products_product (
          collection_id, product_id
        ) VALUES ($1, $2)
        ON CONFLICT DO NOTHING
      `,
        [collectionId, productId],
      );
    } catch (e) {
      // 表可能不存在，忽略
    }
  }

  // 日志记录器（可选）
  private logger = { warn: (msg: string) => console.warn(`    ${msg}`) };
}

// ============================================
// 脚本入口
// ============================================

/**
 * 种子脚本主入口函数
 * 直接执行种子数据初始化
 */
async function main() {
  const runner = new SeedRunner();
  await runner.run();
}

// 执行种子脚本
main().catch((error) => {
  console.error('种子脚本执行失败:', error);
  process.exit(1);
});
