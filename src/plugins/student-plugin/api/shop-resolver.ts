/**
 * ============================================================================
 * 模块名称: M4 学生管理插件 - Shop API Resolver
 * 模块描述: 小程序端GraphQL解析器，处理学生查询和变更操作
 * 作者: Campus Mall Team
 * 创建日期: 2025-05-13
 * ============================================================================
 */

import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import {
  Ctx,
  RequestContext,
  ID,
  Customer,
  ForbiddenError,
  UserInputError,
} from '@vendure/core';

import { StudentService, CreateStudentInput, UpdateStudentInput } from '../services/student.service';
import { Student } from '../entities/student.entity';

@Resolver()
export class StudentShopResolver {
  constructor(private studentService: StudentService) {}

  /**
   * ------------------------------------------------------------------------
   * 辅助方法：从上下文中获取当前登录用户（Customer）
   * ------------------------------------------------------------------------
   */
  private async getCurrentCustomer(ctx: RequestContext): Promise<Customer> {
    // 检查用户是否已登录
    if (!ctx.activeUserId) {
      throw new ForbiddenError('请先登录后再操作');
    }

    // 通过用户ID查询Customer
    const customerRepo = (ctx as any).session?.cache?.customer;
    if (!customerRepo) {
      // 从数据库中查询Customer
      const customer = await this.getCustomerFromUserId(ctx, ctx.activeUserId);
      if (!customer) {
        throw new ForbiddenError('未找到关联的家长信息');
      }
      return customer;
    }

    // 直接从session中获取customer
    const customer = await ctx.session?.getCustomer();
    if (!customer) {
      throw new ForbiddenError('未找到关联的家长信息');
    }
    return customer;
  }

  /**
   * ------------------------------------------------------------------------
   * 通过用户ID查询Customer
   * ------------------------------------------------------------------------
   */
  private async getCustomerFromUserId(
    ctx: RequestContext,
    userId: ID,
  ): Promise<Customer | null> {
    try {
      const { connection } = ctx as any;
      if (connection) {
        const customerRepo = connection.getRepository(Customer);
        return customerRepo.findOne({
          where: { user: { id: userId as string } },
        });
      }
      return null;
    } catch {
      return null;
    }
  }

  // ==========================================================================
  // Query 查询操作
  // ==========================================================================

  /**
   * 查询当前家长绑定的所有学生列表
   * 需要登录权限
   */
  @Query()
  async students(@Ctx() ctx: RequestContext): Promise<Student[]> {
    const customer = await this.getCurrentCustomer(ctx);
    return this.studentService.findStudentsByCustomer(ctx, customer.id);
  }

  /**
   * 根据ID查询学生详情
   * 校验该学生是否属于当前家长
   */
  @Query()
  async student(
    @Ctx() ctx: RequestContext,
    @Args('id') id: ID,
  ): Promise<Student | null> {
    const customer = await this.getCurrentCustomer(ctx);
    const students = await this.studentService.findStudentsByCustomer(
      ctx,
      customer.id,
    );

    // 校验该学生是否属于当前家长
    const found = students.find((s) => s.id === id);
    if (!found) {
      throw new ForbiddenError('无权访问该学生信息');
    }
    return found;
  }

  /**
   * 查询当前默认学生
   */
  @Query()
  async activeStudent(@Ctx() ctx: RequestContext): Promise<Student | null> {
    const customer = await this.getCurrentCustomer(ctx);
    return this.studentService.findDefaultStudent(ctx, customer.id);
  }

  // ==========================================================================
  // Mutation 变更操作
  // ==========================================================================

  /**
   * 新增学生
   * 创建学生并自动绑定到当前家长
   */
  @Mutation()
  async createStudent(
    @Ctx() ctx: RequestContext,
    @Args('input') input: CreateStudentInput,
  ): Promise<Student> {
    const customer = await this.getCurrentCustomer(ctx);
    return this.studentService.createStudent(ctx, input, customer);
  }

  /**
   * 更新学生信息
   * 校验该学生是否属于当前家长
   */
  @Mutation()
  async updateStudent(
    @Ctx() ctx: RequestContext,
    @Args('id') id: ID,
    @Args('input') input: UpdateStudentInput,
  ): Promise<Student> {
    const customer = await this.getCurrentCustomer(ctx);
    const students = await this.studentService.findStudentsByCustomer(
      ctx,
      customer.id,
    );

    // 权限校验
    const found = students.find((s) => s.id === id);
    if (!found) {
      throw new ForbiddenError('无权修改该学生信息');
    }

    return this.studentService.updateStudent(ctx, id, input);
  }

  /**
   * 删除学生
   * 校验该学生是否属于当前家长
   */
  @Mutation()
  async deleteStudent(
    @Ctx() ctx: RequestContext,
    @Args('id') id: ID,
  ): Promise<boolean> {
    const customer = await this.getCurrentCustomer(ctx);
    const students = await this.studentService.findStudentsByCustomer(
      ctx,
      customer.id,
    );

    // 权限校验
    const found = students.find((s) => s.id === id);
    if (!found) {
      throw new ForbiddenError('无权删除该学生信息');
    }

    return this.studentService.deleteStudent(ctx, id);
  }

  /**
   * 设置默认学生
   */
  @Mutation()
  async setDefaultStudent(
    @Ctx() ctx: RequestContext,
    @Args('id') id: ID,
  ): Promise<Student> {
    const customer = await this.getCurrentCustomer(ctx);

    // 校验该学生是否属于当前家长
    const students = await this.studentService.findStudentsByCustomer(
      ctx,
      customer.id,
    );
    const found = students.find((s) => s.id === id);
    if (!found) {
      throw new UserInputError('该学生不在您的绑定列表中');
    }

    return this.studentService.setDefaultStudent(ctx, customer.id, id);
  }
}
