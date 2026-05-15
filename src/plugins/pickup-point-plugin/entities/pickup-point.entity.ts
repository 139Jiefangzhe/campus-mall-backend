/**
 * ============================================================================
 * 模块名称: M5 自提点管理插件 - 自提点实体
 * 模块描述: 定义自提点信息实体，包含名称、地址、经纬度、营业时间等
 * 作者: Campus Mall Team
 * 创建日期: 2025-05-13
 * ============================================================================
 */

import { Column, Entity, Index } from 'typeorm';

import { VendureEntity, DeepPartial } from '@vendure/core';

/**
 * 自提点实体
 * 用于存储校园自提点的基本信息，支持按学校和地理位置查询
 */
@Entity('pickup_point')
@Index(['schoolId']) // 为schoolId创建索引，加速按学校筛选
@Index(['isActive']) // 为isActive创建索引，加速筛选可用自提点
export class PickupPoint extends VendureEntity {
  constructor(input?: DeepPartial<PickupPoint>) {
    super(input);
  }

  /** 自提点名称（如："第一食堂自提柜"） */
  @Column({ type: 'varchar', length: 200, comment: '自提点名称' })
  name: string;

  /** 学校ID，用于关联学校 */
  @Column({ type: 'varchar', length: 100, comment: '学校ID' })
  schoolId: string;

  /** 学校名称（冗余存储，避免频繁关联查询） */
  @Column({ type: 'varchar', length: 200, comment: '学校名称' })
  schoolName: string;

  /** 详细地址 */
  @Column({ type: 'varchar', length: 500, comment: '详细地址' })
  address: string;

  /** 经度，使用decimal类型保证精度（小数点后7位，精度约1厘米） */
  @Column('decimal', { precision: 10, scale: 7, comment: '经度' })
  longitude: number;

  /** 纬度，使用decimal类型保证精度 */
  @Column('decimal', { precision: 10, scale: 7, comment: '纬度' })
  latitude: number;

  /** 营业时间（如："09:00-18:00"） */
  @Column({ type: 'varchar', length: 100, comment: '营业时间' })
  businessHours: string;

  /** 联系电话，可为空 */
  @Column({
    type: 'varchar',
    length: 50,
    nullable: true,
    comment: '联系电话',
  })
  contactPhone: string | null;

  /** 是否启用，默认启用 */
  @Column({ type: 'boolean', default: true, comment: '是否启用' })
  isActive: boolean;

  /** 负责人姓名，可为空 */
  @Column({
    type: 'varchar',
    length: 100,
    nullable: true,
    comment: '负责人',
  })
  manager: string | null;

  /**
   * 距离计算字段（非持久化）
   * 在Shop API中根据用户位置计算，不存储到数据库
   */
  distance?: number | null;
}
