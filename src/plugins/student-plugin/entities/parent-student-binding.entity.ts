/**
 * ============================================================================
 * 模块名称: M4 学生管理插件 - 家长学生绑定实体
 * 模块描述: 定义家长与学生之间的绑定关系，支持多家长绑定同一学生
 * 作者: Campus Mall Team
 * 创建日期: 2025-05-13
 * ============================================================================
 */

import { Column, Entity, ManyToOne, JoinColumn, Index } from 'typeorm';

import {
  VendureEntity,
  Customer,
  DeepPartial,
} from '@vendure/core';

import { Student } from './student.entity';

/**
 * 家长学生绑定实体
 * 用于记录家长与学生的绑定关系，支持一个学生被多个家长绑定
 */
@Entity('parent_student_binding')
@Index(['parent', 'student'], { unique: true })
export class ParentStudentBinding extends VendureEntity {
  constructor(input?: DeepPartial<ParentStudentBinding>) {
    super(input);
  }

  /**
   * 关联的家长（Customer）
   * eager: true 表示自动加载关联的家长信息
   */
  @ManyToOne(() => Customer, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'parentId' })
  parent: Customer;

  /**
   * 关联的学生
   * eager: true 表示自动加载关联的学生信息
   */
  @ManyToOne(() => Student, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'studentId' })
  student: Student;

  /**
   * 家长与学生的关系
   * 例如：父亲、母亲、其他
   */
  @Column({ type: 'varchar', length: 50, comment: '关系：父亲、母亲、其他' })
  relation: string;

  /**
   * 是否为默认绑定
   * 当家长有多个学生时，默认绑定的学生会优先展示
   */
  @Column({ type: 'boolean', default: false, comment: '是否默认绑定' })
  isDefault: boolean;
}
