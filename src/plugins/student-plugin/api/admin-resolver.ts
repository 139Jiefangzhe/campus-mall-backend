/**
 * ============================================================================
 * 模块名称: M4 学生管理插件 - Admin API Resolver
 * 模块描述: 管理后台GraphQL解析器，提供学生CRUD和筛选功能
 * 作者: Campus Mall Team
 * 创建日期: 2025-05-13
 * ============================================================================
 */

import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import {
  Ctx,
  RequestContext,
  ID,
  Permission,
  Allow,
  Transaction,
  UserInputError,
  Logger,
  PaginatedList,
} from '@vendure/core';

import { StudentService, CreateStudentInput, UpdateStudentInput } from '../services/student.service';
import { Student } from '../entities/student.entity';

/**
 * Admin 列表查询选项接口
 */
interface StudentListOptions {
  skip?: number | null;
  take?: number | null;
  filter?: any;
  sort?: any;
}

/**
 * 删除响应类型
 */
interface DeletionResponse {
  result: 'DELETED' | 'NOT_DELETED';
  message?: string;
}

@Resolver()
export class StudentAdminResolver {
  private readonly loggerContext = 'StudentAdminResolver';

  constructor(private studentService: StudentService) {}

  // ==========================================================================
  // Query 查询操作
  // ==========================================================================

  /**
   * 查询学生列表（支持分页、筛选、排序）
   * 需要 SuperAdmin 或 ReadSettings 权限
   */
  @Query()
  @Allow(Permission.SuperAdmin)
  @Allow(Permission.ReadSettings)
  async studentsAdmin(
    @Ctx() ctx: RequestContext,
    @Args('options') options?: StudentListOptions | null,
  ): Promise<PaginatedList<Student>> {
    try {
      const listOptions = {
        skip: options?.skip ?? undefined,
        take: options?.take ?? undefined,
        filter: options?.filter ?? undefined,
        sort: options?.sort ?? undefined,
      };

      return this.studentService.findAll(ctx, listOptions);
    } catch (error) {
      Logger.error(`Admin查询学生列表失败: ${error.message}`, this.loggerContext);
      throw error;
    }
  }

  /**
   * 根据ID查询学生详情
   * 需要 SuperAdmin 或 ReadSettings 权限
   */
  @Query()
  @Allow(Permission.SuperAdmin)
  @Allow(Permission.ReadSettings)
  async studentAdmin(
    @Ctx() ctx: RequestContext,
    @Args('id') id: ID,
  ): Promise<Student | null> {
    return this.studentService.findOne(ctx, id);
  }

  // ==========================================================================
  // Mutation 变更操作
  // ==========================================================================

  /**
   * Admin：创建学生
   * 需要 SuperAdmin 权限
   */
  @Mutation()
  @Allow(Permission.SuperAdmin)
  @Transaction()
  async createStudentAdmin(
    @Ctx() ctx: RequestContext,
    @Args('input') input: CreateStudentInput,
  ): Promise<Student> {
    Logger.info(`Admin创建学生: ${input.name}`, this.loggerContext);
    return this.studentService.createStudent(ctx, input);
  }

  /**
   * Admin：更新学生
   * 需要 SuperAdmin 权限
   */
  @Mutation()
  @Allow(Permission.SuperAdmin)
  @Transaction()
  async updateStudentAdmin(
    @Ctx() ctx: RequestContext,
    @Args('id') id: ID,
    @Args('input') input: UpdateStudentInput,
  ): Promise<Student> {
    Logger.info(`Admin更新学生 ID: ${id}`, this.loggerContext);
    return this.studentService.updateStudent(ctx, id, input);
  }

  /**
   * Admin：删除学生
   * 需要 SuperAdmin 权限
   */
  @Mutation()
  @Allow(Permission.SuperAdmin)
  @Transaction()
  async deleteStudentAdmin(
    @Ctx() ctx: RequestContext,
    @Args('id') id: ID,
  ): Promise<DeletionResponse> {
    try {
      Logger.info(`Admin删除学生 ID: ${id}`, this.loggerContext);
      const success = await this.studentService.deleteStudent(ctx, id);

      if (success) {
        return {
          result: 'DELETED',
          message: '学生删除成功',
        };
      } else {
        return {
          result: 'NOT_DELETED',
          message: '未找到该学生或删除失败',
        };
      }
    } catch (error) {
      Logger.error(`Admin删除学生失败: ${error.message}`, this.loggerContext);
      return {
        result: 'NOT_DELETED',
        message: error instanceof Error ? error.message : '删除失败',
      };
    }
  }
}
