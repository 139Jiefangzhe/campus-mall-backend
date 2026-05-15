/**
 * ============================================================================
 * 模块名称: M4 学生管理插件 - 学生实体
 * 模块描述: 定义学生信息实体，包含姓名、学校、年级、班级、宿舍号等信息
 * 作者: Campus Mall Team
 * 创建日期: 2025-05-13
 * ============================================================================
 */

import {
  Column,
  Entity,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';

import {
  VendureEntity,
  Customer,
  DeepPartial,
} from '@vendure/core';

import { ParentStudentBinding } from './parent-student-binding.entity';

/**
 * 学生实体
 * 用于存储学生的基本信息，一个学生可以绑定多个家长
 */
@Entity('student')
export class Student extends VendureEntity {
  constructor(input?: DeepPartial<Student>) {
    super(input);
  }

  /** 学生姓名 */
  @Column({ type: 'varchar', length: 100, comment: '学生姓名' })
  name: string;

  /** 学校ID，用于关联学校 */
  @Column({ type: 'varchar', length: 100, comment: '学校ID' })
  schoolId: string;

  /** 学校名称（冗余存储，避免频繁关联查询） */
  @Column({ type: 'varchar', length: 200, comment: '学校名称' })
  schoolName: string;

  /** 年级：七年级、八年级、九年级等 */
  @Column({ type: 'varchar', length: 50, comment: '年级' })
  grade: string;

  /** 班级：1班、2班等 */
  @Column({ type: 'varchar', length: 50, comment: '班级' })
  class: string;

  /** 宿舍号/房间号，可为空 */
  @Column({ type: 'varchar', length: 50, nullable: true, comment: '宿舍号' })
  roomNumber: string | null;

  /**
   * 关联的家长（Customer）
   * 一个学生可以属于一个家长账户
   */
  @ManyToOne(() => Customer, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'customerId' })
  customer: Customer | null;

  /** 是否默认学生（用于快速下单等场景） */
  @Column({ type: 'boolean', default: false, comment: '是否默认学生' })
  isDefault: boolean;

  /**
   * 家长绑定关系列表
   * 一个学生可以被多个家长绑定
   */
  @OneToMany(() => ParentStudentBinding, (binding) => binding.student, {
    cascade: true,
  })
  bindings: ParentStudentBinding[];
}
