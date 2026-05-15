/**
 * ============================================================================
 * 模块名称: M5 自提点管理插件 - 种子数据
 * 模块描述: 提供自提点初始化数据，覆盖不同学校
 * 作者: Campus Mall Team
 * 创建日期: 2025-05-13
 * ============================================================================
 */

import {
  RequestContext,
  TransactionalConnection,
  Logger,
} from '@vendure/core';

import { PickupPoint } from './entities/pickup-point.entity';

/**
 * 种子数据：自提点列表
 * 覆盖3所不同学校，每所学校2个自提点
 */
export const pickupPointSeedData: Partial<PickupPoint>[] = [
  // ============ 实验中学 ============
  {
    name: '实验中学南门自提柜',
    schoolId: 'school_001',
    schoolName: '实验中学',
    address: '实验中学南门东侧100米菜鸟驿站',
    longitude: 116.4074,
    latitude: 39.9042,
    businessHours: '08:00-21:00',
    contactPhone: '13800138001',
    isActive: true,
    manager: '张师傅',
  },
  {
    name: '实验中学食堂自提点',
    schoolId: 'school_001',
    schoolName: '实验中学',
    address: '实验中学第三食堂一楼东侧',
    longitude: 116.4085,
    latitude: 39.9055,
    businessHours: '07:00-19:00',
    contactPhone: '13800138002',
    isActive: true,
    manager: '李阿姨',
  },

  // ============ 育才中学 ============
  {
    name: '育才中学北门快递中心',
    schoolId: 'school_002',
    schoolName: '育才中学',
    address: '育才中学北门旁快递服务中心',
    longitude: 116.3974,
    latitude: 39.9142,
    businessHours: '09:00-20:00',
    contactPhone: '13900139001',
    isActive: true,
    manager: '王师傅',
  },
  {
    name: '育才中学图书馆自提柜',
    schoolId: 'school_002',
    schoolName: '育才中学',
    address: '育才中学图书馆地下一层智能柜',
    longitude: 116.396,
    latitude: 39.915,
    businessHours: '08:00-22:00',
    contactPhone: '13900139002',
    isActive: true,
    manager: '刘老师',
  },

  // ============ 外国语学校 ============
  {
    name: '外国语学院东门驿站',
    schoolId: 'school_003',
    schoolName: '外国语学校',
    address: '外国语学校东门商业街2号店铺',
    longitude: 116.4174,
    latitude: 39.8942,
    businessHours: '09:00-21:00',
    contactPhone: '13700137001',
    isActive: true,
    manager: '陈师傅',
  },
];

/**
 * 自提点种子数据导入函数
 *
 * @param ctx Vendure请求上下文
 * @param connection 数据库连接
 * @returns 导入的自提点数量
 */
export async function seedPickupPoints(
  ctx: RequestContext,
  connection: TransactionalConnection,
): Promise<number> {
  const logger = new Logger('PickupPointSeed');
  const repo = connection.getRepository(ctx, PickupPoint);

  Logger.info('开始导入自提点种子数据...');

  let count = 0;

  for (const data of pickupPointSeedData) {
    // 检查是否已存在同名自提点（避免重复导入）
    const existing = await repo.findOne({
      where: { name: data.name },
    });

    if (!existing) {
      const pickupPoint = new PickupPoint(data as any);
      await repo.save(pickupPoint);
      count++;
      Logger.info(`创建自提点: ${data.name}`);
    } else {
      Logger.info(`自提点已存在，跳过: ${data.name}`);
    }
  }

  Logger.info(`自提点种子数据导入完成，新增 ${count} 个自提点`);
  return count;
}

/**
 * 单独的种子脚本入口（用于 npm run seed 调用）
 *
 * 使用方式：
 * ```
 * import { seedPickupPointsStandalone } from './seed';
 * // 在种子脚本中调用
 * await seedPickupPointsStandalone(app);
 * ```
 */
export async function seedPickupPointsStandalone(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  vendureApp: any,
): Promise<void> {
  const logger = new Logger('PickupPointSeedStandalone');

  try {
    // 从Vendure应用中获取必要的服务
    const connection: TransactionalConnection =
      vendureApp.get(TransactionalConnection);

    // 创建系统级请求上下文（用于种子数据导入）
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    const ctx = await vendureApp.get(RequestContext).deserialize({} as any);

    const count = await seedPickupPoints(ctx, connection);
    Logger.info(`种子脚本执行完成，共导入 ${count} 个自提点`);
  } catch (error) {
    Logger.error(
      `种子脚本执行失败: ${error instanceof Error ? error.message : String(error)}`,
    );
    throw error;
  }
}
