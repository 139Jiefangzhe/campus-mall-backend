/**
 * 模块：M7-微信小程序API
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 * 文件说明：用户领取优惠券实体定义
 */

import { DeepPartial, VendureEntity, ID, Customer, Order } from '@vendure/core';
import { Column, Entity, ManyToOne, JoinColumn } from 'typeorm';
import { Coupon } from './coupon.entity';
import { CouponStatus } from '../types';

/**
 * 用户优惠券实体
 * 记录每个用户领取的优惠券实例
 */
@Entity('customer_coupon')
export class CustomerCoupon extends VendureEntity {
  constructor(input?: DeepPartial<CustomerCoupon>) {
    super(input);
  }

  /** 关联的客户 */
  @ManyToOne(() => Customer, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'customer_id' })
  customer: Customer;

  @Column({ name: 'customer_id' })
  customerId: ID;

  /** 关联的优惠券模板 */
  @ManyToOne(() => Coupon, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'coupon_id' })
  coupon: Coupon;

  @Column({ name: 'coupon_id' })
  couponId: ID;

  /** 状态：unused(未使用)、used(已使用)、expired(已过期) */
  @Column({ type: 'varchar', length: 20, default: CouponStatus.UNUSED })
  status: CouponStatus;

  /** 使用时间 */
  @Column({ type: 'datetime', nullable: true, name: 'used_at' })
  usedAt: Date | null;

  /** 关联的订单（使用时填充） */
  @ManyToOne(() => Order, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'order_id' })
  order: Order | null;

  @Column({ name: 'order_id', nullable: true })
  orderId: ID | null;

  /** 领取时间 */
  @Column({ type: 'datetime', name: 'claimed_at' })
  claimedAt: Date;

  /** 有效期开始时间 */
  @Column({ type: 'datetime', name: 'valid_from' })
  validFrom: Date;

  /** 有效期结束时间 */
  @Column({ type: 'datetime', name: 'valid_to' })
  validTo: Date;
}
