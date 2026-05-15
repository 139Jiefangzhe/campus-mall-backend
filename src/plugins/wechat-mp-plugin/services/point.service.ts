/**
 * 模块：M7-微信小程序API
 * 作者：Campus Mall Team
 * 创建日期：2024-01-15
 * 文件说明：积分服务
 * 功能：积分查询、积分明细、积分兑换、积分获得和消费
 */

import { Injectable } from '@nestjs/common';
import {
  RequestContext,
  OrderService,
  Order,
  ID,
  Logger,
  TransactionalConnection,
  UserInputError,
} from '@vendure/core';
import { Repository } from 'typeorm';
import { PointRecord, PointRule } from '../entities';
import { PointType, PointInfo, ListOptions, PaginatedList } from '../types';

/**
 * 积分服务
 * 处理积分的查询、获得、消费和兑换
 */
@Injectable()
export class PointService {
  private readonly loggerContext = 'PointService';

  // 积分兑换比例：X积分 = 1元（分）
  private readonly EXCHANGE_RATE = 100; // 100积分 = 1元

  constructor(
    private connection: TransactionalConnection,
    private orderService: OrderService,
  ) {}

  /**
   * 查询当前用户的积分余额
   * @param ctx - 请求上下文
   * @returns 积分余额
   */
  async getPointBalance(ctx: RequestContext): Promise<number> {
    try {
      const customerId = ctx.activeUserId;
      if (!customerId) {
        return 0;
      }

      const pointRecordRepo = this.connection.rawConnection.getRepository(PointRecord);

      // 查询最新的积分记录获取当前余额
      const latestRecord = await pointRecordRepo
        .createQueryBuilder('record')
        .where('record.customerId = :customerId', { customerId: customerId.toString() })
        .orderBy('record.createdAt', 'DESC')
        .addOrderBy('record.id', 'DESC')
        .getOne();

      const balance = latestRecord ? latestRecord.balance : 0;

      Logger.debug(`查询积分余额: customer=${customerId}, balance=${balance}`, 'PointService');
      return balance;
    } catch (error) {
      Logger.error(`查询积分余额失败: ${error.message}`, 'PointService');
      return 0;
    }
  }

  /**
   * 查询积分明细
   * @param ctx - 请求上下文
   * @param options - 查询选项
   * @returns 分页的积分记录列表
   */
  async findPointRecords(
    ctx: RequestContext,
    options: ListOptions = {},
  ): Promise<PaginatedList<PointRecord>> {
    try {
      const customerId = ctx.activeUserId;
      if (!customerId) {
        return { items: [], totalItems: 0 };
      }

      const { skip = 0, take = 20, sort = { createdAt: 'DESC' } } = options;
      const pointRecordRepo = this.connection.rawConnection.getRepository(PointRecord);

      const queryBuilder = pointRecordRepo
        .createQueryBuilder('record')
        .leftJoinAndSelect('record.order', 'order')
        .where('record.customerId = :customerId', { customerId: customerId.toString() })
        .skip(skip)
        .take(take);

      // 排序
      const [sortField, sortOrder] = Object.entries(sort)[0] || ['createdAt', 'DESC'];
      queryBuilder.orderBy(`record.${sortField}`, sortOrder);

      const [items, totalItems] = await queryBuilder.getManyAndCount();

      Logger.debug(`查询积分明细: customer=${customerId}, count=${items.length}`, 'PointService');
      return { items, totalItems };
    } catch (error) {
      Logger.error(`查询积分明细失败: ${error.message}`, 'PointService');
      throw new Error('查询积分明细失败');
    }
  }

  /**
   * 查询积分汇总信息
   * @param ctx - 请求上下文
   * @returns 积分信息（余额、累计获得、累计消费）
   */
  async getPointInfo(ctx: RequestContext): Promise<PointInfo> {
    try {
      const customerId = ctx.activeUserId;
      if (!customerId) {
        return { balance: 0, totalEarned: 0, totalConsumed: 0 };
      }

      const pointRecordRepo = this.connection.rawConnection.getRepository(PointRecord);

      // 计算累计获得（正数amount）
      const earnedResult = await pointRecordRepo
        .createQueryBuilder('record')
        .select('SUM(record.amount)', 'total')
        .where('record.customerId = :customerId', { customerId: customerId.toString() })
        .andWhere('record.amount > 0')
        .getRawOne();

      // 计算累计消费（负数amount的绝对值）
      const consumedResult = await pointRecordRepo
        .createQueryBuilder('record')
        .select('SUM(ABS(record.amount))', 'total')
        .where('record.customerId = :customerId', { customerId: customerId.toString() })
        .andWhere('record.amount < 0')
        .getRawOne();

      const balance = await this.getPointBalance(ctx);
      const totalEarned = parseInt(earnedResult?.total || '0', 10);
      const totalConsumed = parseInt(consumedResult?.total || '0', 10);

      return {
        balance,
        totalEarned,
        totalConsumed,
      };
    } catch (error) {
      Logger.error(`查询积分信息失败: ${error.message}`, 'PointService');
      return { balance: 0, totalEarned: 0, totalConsumed: 0 };
    }
  }

  /**
   * 积分兑换（抵扣订单金额）
   * @param ctx - 请求上下文
   * @param orderId - 订单ID
   * @param points - 要使用的积分数量
   * @returns 更新后的订单
   */
  async exchangePoints(ctx: RequestContext, orderId: ID, points: number): Promise<Order> {
    try {
      const customerId = ctx.activeUserId;
      if (!customerId) {
        throw new UserInputError('请先登录');
      }

      // 参数校验
      if (points <= 0) {
        throw new UserInputError('积分数量必须大于0');
      }

      // 1. 检查订单
      const order = await this.orderService.findOne(ctx, orderId);
      if (!order) {
        throw new UserInputError('订单不存在');
      }

      // 2. 检查积分余额
      const balance = await this.getPointBalance(ctx);
      if (balance < points) {
        throw new UserInputError(`积分余额不足，当前余额: ${balance}`);
      }

      // 3. 计算可抵扣金额
      const discountAmount = Math.floor(points / this.EXCHANGE_RATE) * 100; // 转换为分
      if (discountAmount <= 0) {
        throw new UserInputError('积分不足以抵扣金额');
      }

      // 4. 积分不能超过订单金额
      const maxDiscount = order.totalWithTax;
      const actualDiscount = Math.min(discountAmount, maxDiscount);
      const actualPoints = Math.min(points, Math.ceil(maxDiscount / 100) * this.EXCHANGE_RATE);

      // 5. 创建积分消费记录
      await this.consumePoints(ctx, actualPoints, `订单${order.code}积分抵扣`);

      // 6. 将积分抵扣作为订单折扣
      // 更新订单的customFields记录积分抵扣信息
      const orderRepo = this.connection.rawConnection.getRepository(Order);
      const orderEntity = await orderRepo.findOne({
        where: { id: orderId as string },
      });

      if (orderEntity) {
        (orderEntity as any).customFields = {
          ...((orderEntity as any).customFields || {}),
          pointDiscount: actualDiscount,
          pointUsed: actualPoints,
        };
        await orderRepo.save(orderEntity);
      }

      Logger.log(
        `积分兑换成功: orderId=${orderId}, points=${actualPoints}, discount=${actualDiscount}`,
        'PointService',
      );

      // 返回更新后的订单
      return (await this.orderService.findOne(ctx, orderId)) as Order;
    } catch (error) {
      if (error instanceof UserInputError) {
        throw error;
      }
      Logger.error(`积分兑换失败: ${error.message}`, 'PointService');
      throw new Error('积分兑换失败');
    }
  }

  /**
   * 积分获得（下单完成后）
   * 根据订单金额按比例给用户增加积分
   * @param ctx - 请求上下文
   * @param order - 已完成的订单
   * @returns 积分记录
   */
  async earnPoints(ctx: RequestContext, order: Order): Promise<PointRecord> {
    try {
      const customerId = ctx.activeUserId;
      if (!customerId) {
        throw new UserInputError('请先登录');
      }

      // 1. 查询有效的积分规则
      const pointRuleRepo = this.connection.rawConnection.getRepository(PointRule);
      const orderRule = await pointRuleRepo.findOne({
        where: {
          type: 'order' as any,
          isActive: true,
        },
      });

      // 2. 计算应得积分
      const ratio = orderRule ? orderRule.ratio : 1; // 默认1元=1积分
      const earnedPoints = Math.floor(order.subTotalWithTax / 100 * ratio); // subTotal是分为单位，转成元

      if (earnedPoints <= 0) {
        Logger.debug(`订单金额不足，不发放积分: orderCode=${order.code}`, 'PointService');
        return null as any;
      }

      // 3. 获取当前余额
      const currentBalance = await this.getPointBalance(ctx);

      // 4. 创建积分记录
      const pointRecordRepo = this.connection.rawConnection.getRepository(PointRecord);
      const record = pointRecordRepo.create({
        customerId: customerId.toString() as any,
        amount: earnedPoints,
        balance: currentBalance + earnedPoints,
        type: PointType.EARN,
        source: `订单${order.code}消费获得`,
        orderId: order.id as any,
      });

      const saved = await pointRecordRepo.save(record);

      Logger.log(
        `积分发放成功: orderCode=${order.code}, points=${earnedPoints}, balance=${saved.balance}`,
        'PointService',
      );

      return saved;
    } catch (error) {
      Logger.error(`积分发放失败: ${error.message}`, 'PointService');
      throw error;
    }
  }

  /**
   * 积分消费（抵扣时）
   * @param ctx - 请求上下文
   * @param amount - 消耗的积分数量
   * @param source - 来源描述
   * @returns 积分记录
   */
  async consumePoints(ctx: RequestContext, amount: number, source: string): Promise<PointRecord> {
    try {
      const customerId = ctx.activeUserId;
      if (!customerId) {
        throw new UserInputError('请先登录');
      }

      if (amount <= 0) {
        throw new UserInputError('消耗积分必须大于0');
      }

      // 检查余额
      const currentBalance = await this.getPointBalance(ctx);
      if (currentBalance < amount) {
        throw new UserInputError(`积分余额不足，当前余额: ${currentBalance}`);
      }

      // 创建积分消费记录（amount为负数）
      const pointRecordRepo = this.connection.rawConnection.getRepository(PointRecord);
      const record = pointRecordRepo.create({
        customerId: customerId.toString() as any,
        amount: -amount,
        balance: currentBalance - amount,
        type: PointType.CONSUME,
        source,
        orderId: null,
      });

      const saved = await pointRecordRepo.save(record);

      Logger.log(
        `积分消费成功: amount=${amount}, balance=${saved.balance}, source=${source}`,
        'PointService',
      );

      return saved;
    } catch (error) {
      if (error instanceof UserInputError) {
        throw error;
      }
      Logger.error(`积分消费失败: ${error.message}`, 'PointService');
      throw error;
    }
  }

  /**
   * 积分退还（订单取消时）
   * @param ctx - 请求上下文
   * @param order - 被取消的订单
   * @returns 积分记录
   */
  async refundPoints(ctx: RequestContext, order: Order): Promise<PointRecord | null> {
    try {
      const customerId = ctx.activeUserId;
      if (!customerId) {
        return null;
      }

      // 1. 查找该订单是否有积分消费记录
      const pointRecordRepo = this.connection.rawConnection.getRepository(PointRecord);
      const consumeRecord = await pointRecordRepo.findOne({
        where: {
          customerId: customerId.toString() as any,
          orderId: order.id as any,
          type: PointType.CONSUME as any,
        },
      });

      if (!consumeRecord) {
        Logger.debug(`订单无积分消费记录，无需退还: orderCode=${order.code}`, 'PointService');
        return null;
      }

      // 2. 退还积分（返还消费的积分）
      const refundAmount = Math.abs(consumeRecord.amount);
      const currentBalance = await this.getPointBalance(ctx);

      const record = pointRecordRepo.create({
        customerId: customerId.toString() as any,
        amount: refundAmount,
        balance: currentBalance + refundAmount,
        type: PointType.REFUND,
        source: `订单${order.code}取消退还`,
        orderId: order.id as any,
      });

      const saved = await pointRecordRepo.save(record);

      Logger.log(
        `积分退还成功: orderCode=${order.code}, refund=${refundAmount}, balance=${saved.balance}`,
        'PointService',
      );

      return saved;
    } catch (error) {
      Logger.error(`积分退还失败: ${error.message}`, 'PointService');
      return null;
    }
  }
}
