/**
 * 模块：M7-微信小程序API
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 * 文件说明：积分记录实体定义
 */

import { DeepPartial, VendureEntity, ID, Customer, Order } from '@vendure/core';
import { Column, Entity, ManyToOne, JoinColumn, Index } from 'typeorm';
import { PointType } from '../types';

/**
 * 积分记录实体
 * 记录每个用户的积分变动明细
 */
@Entity('point_record')
@Index(['customerId', 'createdAt'])
export class PointRecord extends VendureEntity {
  constructor(input?: DeepPartial<PointRecord>) {
    super(input);
  }

  /** 关联的客户 */
  @ManyToOne(() => Customer, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'customer_id' })
  customer: Customer;

  @Column({ name: 'customer_id' })
  customerId: ID;

  /**
   * 变动数量
   * 正数表示增加，负数表示减少
   */
  @Column({ type: 'int' })
  amount: number;

  /** 变动后的余额 */
  @Column({ type: 'int' })
  balance: number;

  /** 变动类型：earn(获得)、consume(消费)、refund(退还) */
  @Column({ type: 'varchar', length: 20 })
  type: PointType;

  /** 来源描述，如"订单消费获得"、"积分抵扣" */
  @Column({ type: 'varchar', length: 200 })
  source: string;

  /** 关联的订单（可选） */
  @ManyToOne(() => Order, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'order_id' })
  order: Order | null;

  @Column({ name: 'order_id', nullable: true })
  orderId: ID | null;
}
