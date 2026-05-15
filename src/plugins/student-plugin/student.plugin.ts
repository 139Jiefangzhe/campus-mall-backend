/**
 * ============================================================================
 * 模块名称: M4 学生管理插件 - 插件主文件
 * 模块描述: Vendure插件定义，注册实体、服务、Resolver和GraphQL Schema扩展
 * 作者: Campus Mall Team
 * 创建日期: 2025-05-13
 * ============================================================================
 */

import { PluginCommonModule, VendurePlugin } from '@vendure/core';

// 实体
import { Student } from './entities/student.entity';
import { ParentStudentBinding } from './entities/parent-student-binding.entity';

// 服务
import { StudentService } from './services/student.service';

// Resolvers
import { StudentShopResolver } from './api/shop-resolver';
import { StudentAdminResolver } from './api/admin-resolver';

// Schema 扩展
import { studentShopSchema, studentAdminSchema } from './api/schema-extensions';

/**
 * M4 学生管理插件
 *
 * 功能：
 * 1. 学生信息管理（姓名、学校、年级、班级、宿舍号）
 * 2. 家长-学生绑定管理（支持多家长绑定同一学生）
 * 3. 默认学生设置（方便快速下单）
 *
 * Shop API：
 * - students: 查询当前家长绑定的学生列表
 * - student(id): 根据ID查询学生
 * - activeStudent: 查询默认学生
 * - createStudent: 新增学生
 * - updateStudent: 更新学生信息
 * - deleteStudent: 删除学生
 * - setDefaultStudent: 设置默认学生
 *
 * Admin API：
 * - studentsAdmin: 查询所有学生（支持分页、筛选、排序）
 * - studentAdmin(id): 根据ID查询学生
 * - createStudentAdmin: 创建学生
 * - updateStudentAdmin: 更新学生
 * - deleteStudentAdmin: 删除学生
 */
@VendurePlugin({
  // 导入Vendure通用模块，提供数据库连接、配置等基础能力
  imports: [PluginCommonModule],

  // 注册TypeORM实体，自动创建数据库表
  entities: [Student, ParentStudentBinding],

  // 注册服务，供Resolver注入使用
  providers: [StudentService],

  // 注册GraphQL Resolvers
  shopApiExtensions: {
    // Shop API Schema扩展
    schema: studentShopSchema,
    // Shop API Resolvers
    resolvers: [StudentShopResolver],
  },

  adminApiExtensions: {
    // Admin API Schema扩展
    schema: studentAdminSchema,
    // Admin API Resolvers
    resolvers: [StudentAdminResolver],
  },

  // 插件配置
  configuration: (config) => {
    // 可以在这里进行运行时配置
    return config;
  },
})
export class StudentPlugin {}
