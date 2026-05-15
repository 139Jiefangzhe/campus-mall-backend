/**
 * 模块：M7-微信小程序API
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 * 文件说明：优惠券实体定义
 */

import { DeepPartial, VendureEntity, ID } from '@vendure/core';
import { Column, Entity, OneToMany } from 'typeorm';
import { CustomerCoupon } from './customer-coupon.entity';
import { CouponType, CouponScope } from '../types';

/**
 * 优惠券实体
 * 定义平台可发放的优惠券模板
 */
@Entity('coupon')
export class Coupon extends VendureEntity {
  constructor(input?: DeepPartial<Coupon>) {
    super(input);
  }

  /** 优惠券码，唯一标识 */
  @Column({ unique: true, length: 50 })
  code: string;

  /** 优惠券名称 */
  @Column({ length: 100 })
  name: string;

  /** 优惠券类型：full_reduction(满减)、discount(折扣) */
  @Column({ type: 'varchar', length: 20, default: CouponType.FULL_REDUCTION })
  type: CouponType;

  /**
   * 优惠值
   * 满减类型表示减免金额(分)
   * 折扣类型表示折扣率(如 90 表示9折)
   */
  @Column({ type: 'int', default: 0 })
  value: number;

  /** 最低订单金额(分)，满足此金额才可使用 */
  @Column({ type: 'int', default: 0, name: 'min_order_amount' })
  minOrderAmount: number;

  /** 适用范围：all(全平台)、category(品类)、product(商品) */
  @Column({ type: 'varchar', length: 20, default: CouponScope.ALL })
  scope: CouponScope;

  /** 适用范围目标（品类ID或商品ID，多个用逗号分隔） */
  @Column({ type: 'text', nullable: true, name: 'scope_target' })
  scopeTarget: string;

  /** 总发放数量，-1表示不限量 */
  @Column({ type: 'int', default: -1, name: 'total_quantity' })
  totalQuantity: number;

  /** 已使用数量 */
  @Column({ type: 'int', default: 0, name: 'used_quantity' })
  usedQuantity: number;

  /** 每人限领数量，-1表示不限 */
  @Column({ type: 'int', default: 1, name: 'per_user_limit' })
  perUserLimit: number;

  /** 有效期开始时间 */
  @Column({ type: 'datetime', name: 'valid_from' })
  validFrom: Date;

  /** 有效期结束时间 */
  @Column({ type: 'datetime', name: 'valid_to' })
  validTo: Date;

  /** 是否启用 */
  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive: boolean;

  /** 已领取该优惠券的用户记录 */
  @OneToMany(() => CustomerCoupon, (cc) => cc.coupon)
  customerCoupons: CustomerCoupon[];
}
