/**
 * 模块：M7-微信小程序API
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 * 文件说明：积分规则实体定义
 */

import { DeepPartial, VendureEntity } from '@vendure/core';
import { Column, Entity } from 'typeorm';
import { PointRuleType } from '../types';

/**
 * 积分规则实体
 * 定义积分获取和兑换的规则配置
 */
@Entity('point_rule')
export class PointRule extends VendureEntity {
  constructor(input?: DeepPartial<PointRule>) {
    super(input);
  }

  /** 规则名称 */
  @Column({ length: 100 })
  name: string;

  /** 规则类型：order(订单积分)、signin(签到)、exchange(兑换) */
  @Column({ type: 'varchar', length: 20 })
  type: PointRuleType;

  /**
   * 积分比率
   * order类型：消费1元获得X积分
   * exchange类型：X积分抵扣1元
   * signin类型：每次签到获得X积分
   */
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 1.0 })
  ratio: number;

  /** 规则描述 */
  @Column({ type: 'text', nullable: true })
  description: string;

  /** 是否启用 */
  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive: boolean;

  /** 每日上限（0表示无上限） */
  @Column({ type: 'int', default: 0, name: 'daily_limit' })
  dailyLimit: number;
}
