/**
 * ============================================================================
 * 模块名称: M4 学生管理插件 - 学生服务层
 * 模块描述: 提供学生实体的增删改查、绑定管理、默认设置等业务逻辑
 * 作者: Campus Mall Team
 * 创建日期: 2025-05-13
 * ============================================================================
 */

import { Injectable } from '@nestjs/common';
import {
  TransactionalConnection,
  ID,
  RequestContext,
  Customer,
  UserInputError,
  Logger,
  ListQueryBuilder,
  ListQueryOptions,
  PaginatedList,
} from '@vendure/core';

import { Repository } from 'typeorm';

import { Student } from '../entities/student.entity';
import { ParentStudentBinding } from '../entities/parent-student-binding.entity';

/**
 * 创建学生输入参数
 */
export interface CreateStudentInput {
  name: string;
  schoolId: string;
  schoolName: string;
  grade: string;
  class: string;
  roomNumber?: string | null;
}

/**
 * 更新学生输入参数
 */
export interface UpdateStudentInput {
  name?: string;
  schoolId?: string;
  schoolName?: string;
  grade?: string;
  class?: string;
  roomNumber?: string | null;
}

@Injectable()
export class StudentService {
  private readonly loggerContext = 'StudentService';

  constructor(
    private connection: TransactionalConnection,
    private listQueryBuilder: ListQueryBuilder,
  ) {}

  /**
   * ------------------------------------------------------------------------
   * 获取 Student 的 TypeORM Repository
   * ------------------------------------------------------------------------
   */
  private getStudentRepo(ctx: RequestContext): Repository<Student> {
    return this.connection.getRepository(ctx, Student);
  }

  /**
   * ------------------------------------------------------------------------
   * 获取 ParentStudentBinding 的 TypeORM Repository
   * ------------------------------------------------------------------------
   */
  private getBindingRepo(ctx: RequestContext): Repository<ParentStudentBinding> {
    return this.connection.getRepository(ctx, ParentStudentBinding);
  }

  /**
   * ------------------------------------------------------------------------
   * 创建学生
   * ------------------------------------------------------------------------
   * 1. 创建学生记录
   * 2. 如果指定了家长，自动创建绑定关系
   * ------------------------------------------------------------------------
   */
  async createStudent(
    ctx: RequestContext,
    input: CreateStudentInput,
    customer?: Customer,
  ): Promise<Student> {
    try {
      const studentRepo = this.getStudentRepo(ctx);
      const bindingRepo = this.getBindingRepo(ctx);

      // 创建学生实体
      const student = new Student({
        name: input.name,
        schoolId: input.schoolId,
        schoolName: input.schoolName,
        grade: input.grade,
        class: input.class,
        roomNumber: input.roomNumber ?? null,
        customer: customer ?? null,
        isDefault: false,
      });

      const savedStudent = await studentRepo.save(student);
      Logger.info(`学生创建成功: ${savedStudent.name} (ID: ${savedStudent.id})`, this.loggerContext);

      // 如果传入了家长，自动创建绑定关系
      if (customer) {
        const binding = new ParentStudentBinding({
          parent: customer,
          student: savedStudent,
          relation: '家长', // 默认关系
          isDefault: false,
        });
        await bindingRepo.save(binding);
        Logger.info(
          `自动绑定家长 ${customer.id} 到学生 ${savedStudent.id}`,
          this.loggerContext,
        );
      }

      return savedStudent;
    } catch (error) {
      Logger.error(`创建学生失败: ${error.message}`, this.loggerContext);
      throw new UserInputError(`创建学生失败: ${error.message}`);
    }
  }

  /**
   * ------------------------------------------------------------------------
   * 更新学生信息
   * ------------------------------------------------------------------------
   */
  async updateStudent(
    ctx: RequestContext,
    id: ID,
    input: UpdateStudentInput,
  ): Promise<Student> {
    try {
      const studentRepo = this.getStudentRepo(ctx);
      const student = await studentRepo.findOne({ where: { id: id as string } });

      if (!student) {
        throw new UserInputError(`未找到ID为 ${id} 的学生`);
      }

      // 更新字段
      if (input.name !== undefined) student.name = input.name;
      if (input.schoolId !== undefined) student.schoolId = input.schoolId;
      if (input.schoolName !== undefined) student.schoolName = input.schoolName;
      if (input.grade !== undefined) student.grade = input.grade;
      if (input.class !== undefined) student.class = input.class;
      if (input.roomNumber !== undefined) student.roomNumber = input.roomNumber;

      const updated = await studentRepo.save(student);
      Logger.info(`学生更新成功: ${updated.name} (ID: ${updated.id})`, this.loggerContext);
      return updated;
    } catch (error) {
      Logger.error(`更新学生失败: ${error.message}`, this.loggerContext);
      throw error instanceof UserInputError
        ? error
        : new UserInputError(`更新学生失败: ${error.message}`);
    }
  }

  /**
   * ------------------------------------------------------------------------
   * 删除学生
   * ------------------------------------------------------------------------
   * 删除学生时会级联删除关联的绑定记录（通过数据库外键约束）
   * ------------------------------------------------------------------------
   */
  async deleteStudent(ctx: RequestContext, id: ID): Promise<boolean> {
    try {
      const studentRepo = this.getStudentRepo(ctx);
      const bindingRepo = this.getBindingRepo(ctx);

      // 先删除关联的绑定记录
      await bindingRepo.delete({ student: { id: id as string } });

      // 再删除学生记录
      const result = await studentRepo.delete(id as string);
      const success = result.affected !== undefined && result.affected > 0;

      if (success) {
        Logger.info(`学生删除成功 (ID: ${id})`, this.loggerContext);
      } else {
        Logger.warn(`删除学生失败，未找到ID: ${id}`, this.loggerContext);
      }

      return success;
    } catch (error) {
      Logger.error(`删除学生失败: ${error.message}`, this.loggerContext);
      throw new UserInputError(`删除学生失败: ${error.message}`);
    }
  }

  /**
   * ------------------------------------------------------------------------
   * 根据ID查询学生
   * ------------------------------------------------------------------------
   */
  async findOne(ctx: RequestContext, id: ID): Promise<Student | null> {
    const studentRepo = this.getStudentRepo(ctx);
    return studentRepo.findOne({
      where: { id: id as string },
      relations: ['customer'],
    });
  }

  /**
   * ------------------------------------------------------------------------
   * 查询家长绑定的所有学生列表
   * ------------------------------------------------------------------------
   * 通过 ParentStudentBinding 关联查询
   * ------------------------------------------------------------------------
   */
  async findStudentsByCustomer(
    ctx: RequestContext,
    customerId: ID,
  ): Promise<Student[]> {
    try {
      const bindingRepo = this.getBindingRepo(ctx);

      // 查询该家长的所有绑定关系，包含学生信息
      const bindings = await bindingRepo.find({
        where: { parent: { id: customerId as string } },
        relations: ['student'],
      });

      // 提取学生列表，并按 isDefault 排序（默认的排前面）
      const students = bindings
        .map((binding) => binding.student)
        .filter((s): s is Student => s !== null && s !== undefined);

      // 标记默认学生
      const defaultBinding = bindings.find((b) => b.isDefault);
      if (defaultBinding) {
        for (const student of students) {
          student.isDefault = student.id === defaultBinding.student.id;
        }
      }

      // 默认的排在最前面
      students.sort((a, b) => (b.isDefault ? 1 : 0) - (a.isDefault ? 1 : 0));

      return students;
    } catch (error) {
      Logger.error(`查询家长学生列表失败: ${error.message}`, this.loggerContext);
      throw new UserInputError(`查询学生列表失败: ${error.message}`);
    }
  }

  /**
   * ------------------------------------------------------------------------
   * 按学校筛选学生（Admin 使用）
   * ------------------------------------------------------------------------
   */
  async findStudentsBySchool(
    ctx: RequestContext,
    schoolId: string,
    options?: ListQueryOptions<Student>,
  ): Promise<PaginatedList<Student>> {
    try {
      return this.listQueryBuilder
        .build(Student, options, {
          relations: ['customer', 'bindings'],
          ctx,
          where: { schoolId },
        })
        .getManyAndCount()
        .then(([items, totalItems]) => ({
          items,
          totalItems,
        }));
    } catch (error) {
      Logger.error(`按学校筛选学生失败: ${error.message}`, this.loggerContext);
      throw new UserInputError(`查询失败: ${error.message}`);
    }
  }

  /**
   * ------------------------------------------------------------------------
   * 查询所有学生（Admin 使用，支持分页筛选）
   * ------------------------------------------------------------------------
   */
  async findAll(
    ctx: RequestContext,
    options?: ListQueryOptions<Student>,
  ): Promise<PaginatedList<Student>> {
    try {
      return this.listQueryBuilder
        .build(Student, options, {
          relations: ['customer', 'bindings'],
          ctx,
        })
        .getManyAndCount()
        .then(([items, totalItems]) => ({
          items,
          totalItems,
        }));
    } catch (error) {
      Logger.error(`查询学生列表失败: ${error.message}`, this.loggerContext);
      throw new UserInputError(`查询失败: ${error.message}`);
    }
  }

  /**
   * ------------------------------------------------------------------------
   * 绑定学生到家长
   * ------------------------------------------------------------------------
   * 建立家长与学生的绑定关系
   * ------------------------------------------------------------------------
   */
  async bindStudent(
    ctx: RequestContext,
    parentId: ID,
    studentId: ID,
    relation: string = '家长',
  ): Promise<ParentStudentBinding> {
    try {
      const bindingRepo = this.getBindingRepo(ctx);
      const studentRepo = this.getStudentRepo(ctx);

      // 检查学生是否存在
      const student = await studentRepo.findOne({
        where: { id: studentId as string },
      });
      if (!student) {
        throw new UserInputError(`未找到ID为 ${studentId} 的学生`);
      }

      // 检查是否已存在绑定关系
      const existingBinding = await bindingRepo.findOne({
        where: {
          parent: { id: parentId as string },
          student: { id: studentId as string },
        },
      });

      if (existingBinding) {
        throw new UserInputError('该家长已绑定此学生，请勿重复绑定');
      }

      // 创建新绑定
      const binding = new ParentStudentBinding({
        parent: { id: parentId } as Customer,
        student: student,
        relation,
        isDefault: false,
      });

      const savedBinding = await bindingRepo.save(binding);
      Logger.info(
        `绑定成功: 家长 ${parentId} -> 学生 ${studentId} (${relation})`,
        this.loggerContext,
      );

      return savedBinding;
    } catch (error) {
      Logger.error(`绑定学生失败: ${error.message}`, this.loggerContext);
      throw error instanceof UserInputError
        ? error
        : new UserInputError(`绑定学生失败: ${error.message}`);
    }
  }

  /**
   * ------------------------------------------------------------------------
   * 设置默认学生
   * ------------------------------------------------------------------------
   * 1. 将该家长的所有绑定设置为非默认
   * 2. 将指定学生的绑定设置为默认
   * 3. 同时更新 Student 表的 isDefault 字段
   * ------------------------------------------------------------------------
   */
  async setDefaultStudent(
    ctx: RequestContext,
    parentId: ID,
    studentId: ID,
  ): Promise<Student> {
    try {
      const bindingRepo = this.getBindingRepo(ctx);
      const studentRepo = this.getStudentRepo(ctx);

      // 查找对应的绑定关系
      const binding = await bindingRepo.findOne({
        where: {
          parent: { id: parentId as string },
          student: { id: studentId as string },
        },
        relations: ['student'],
      });

      if (!binding) {
        throw new UserInputError('未找到该家长与学生的绑定关系');
      }

      // 1. 先将该家长的所有绑定设置为非默认
      await bindingRepo.update(
        { parent: { id: parentId as string } },
        { isDefault: false },
      );

      // 2. 将指定绑定设置为默认
      binding.isDefault = true;
      await bindingRepo.save(binding);

      // 3. 更新 Student 表的 isDefault 字段
      // 先将该家长关联的所有学生设置为非默认
      await studentRepo
        .createQueryBuilder()
        .update(Student)
        .set({ isDefault: false })
        .where(
          `id IN (SELECT "studentId" FROM parent_student_binding WHERE "parentId" = :parentId)`,
          { parentId: parentId as string },
        )
        .execute();

      // 再将指定学生设置为默认
      await studentRepo.update(
        { id: studentId as string },
        { isDefault: true },
      );

      Logger.info(
        `设置默认学生成功: 家长 ${parentId} -> 学生 ${studentId}`,
        this.loggerContext,
      );

      return binding.student;
    } catch (error) {
      Logger.error(`设置默认学生失败: ${error.message}`, this.loggerContext);
      throw error instanceof UserInputError
        ? error
        : new UserInputError(`设置默认学生失败: ${error.message}`);
    }
  }

  /**
   * ------------------------------------------------------------------------
   * 获取当前家长的默认学生
   * ------------------------------------------------------------------------
   */
  async findDefaultStudent(
    ctx: RequestContext,
    customerId: ID,
  ): Promise<Student | null> {
    try {
      const bindingRepo = this.getBindingRepo(ctx);

      // 查找默认绑定
      const defaultBinding = await bindingRepo.findOne({
        where: {
          parent: { id: customerId as string },
          isDefault: true,
        },
        relations: ['student'],
      });

      if (defaultBinding && defaultBinding.student) {
        defaultBinding.student.isDefault = true;
        return defaultBinding.student;
      }

      // 如果没有设置默认，返回第一个绑定的学生
      const firstBinding = await bindingRepo.findOne({
        where: {
          parent: { id: customerId as string },
        },
        relations: ['student'],
        order: { createdAt: 'ASC' },
      });

      if (firstBinding && firstBinding.student) {
        firstBinding.student.isDefault = false;
        return firstBinding.student;
      }

      return null;
    } catch (error) {
      Logger.error(`获取默认学生失败: ${error.message}`, this.loggerContext);
      throw new UserInputError(`获取默认学生失败: ${error.message}`);
    }
  }
}
