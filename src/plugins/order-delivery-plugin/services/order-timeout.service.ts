/**
 * ============================================================================
 * 模块名: M3 - 订单超时服务
 * 作者: Campus Mall Team
 * 创建日期: 2025-01-15
 * 描述: 处理订单超时自动取消逻辑，使用Vendure JobQueue实现15分钟延迟取消
 * ============================================================================
 */

import {
    Injectable,
    OnModuleInit,
    OnModuleDestroy,
    ID,
    Logger,
    TransactionalConnection,
    OrderService,
    StockMovementService,
    Order,
    OrderState,
    RequestContext,
    JobQueue,
    JobQueueService,
    EventBus,
    OrderPlacedEvent,
    Ctx,
} from '@vendure/core';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

/**
 * 订单超时任务数据接口
 */
export interface OrderTimeoutJobData {
    orderId: ID;       // 订单ID
    createdAt: number; // 订单创建时间戳
}

/**
 * 订单超时服务
 * 负责调度订单超时检查和自动取消未支付订单
 */
@Injectable()
export class OrderTimeoutService implements OnModuleInit, OnModuleDestroy {
    private readonly loggerContext = 'OrderTimeoutService';
    private orderTimeoutQueue!: JobQueue<OrderTimeoutJobData>;
    private destroy$ = new Subject<void>();

    // 超时时间配置：15分钟（单位：毫秒）
    private readonly TIMEOUT_DURATION_MS = 15 * 60 * 1000;

    constructor(
        private jobQueueService: JobQueueService,
        private connection: TransactionalConnection,
        private orderService: OrderService,
        private stockMovementService: StockMovementService,
        private eventBus: EventBus,
    ) {}

    /**
     * 模块初始化时创建JobQueue并监听订单创建事件
     */
    async onModuleInit(): Promise<void> {
        Logger.info('初始化订单超时服务...', this.loggerContext);

        // 创建订单超时处理队列
        this.orderTimeoutQueue = await this.jobQueueService.createQueue({
            name: 'order-timeout',
            process: async (job) => {
                const { orderId } = job.data;
                Logger.info(
                    `处理订单超时任务 - Job ID: ${job.id}, 订单ID: ${orderId}`,
                    this.loggerContext,
                );
                await this.handleTimeout(orderId);
                return true;
            },
        });

        // 监听订单创建事件，自动调度超时检查
        this.eventBus
            .ofType(OrderPlacedEvent)
            .pipe(takeUntil(this.destroy$))
            .subscribe(async (event) => {
                const order = event.order;
                Logger.info(`订单已创建，调度超时检查 - 订单: ${order.code}`, this.loggerContext);
                await this.scheduleOrderTimeout(order.id);
            });

        Logger.info('订单超时服务初始化完成', this.loggerContext);
    }

    /**
     * 模块销毁时清理资源
     */
    onModuleDestroy(): void {
        Logger.info('销毁订单超时服务...', this.loggerContext);
        this.destroy$.next();
        this.destroy$.complete();
    }

    /**
     * 调度订单超时检查任务
     * 在订单创建后15分钟执行超时检查
     * @param orderId - 订单ID
     */
    async scheduleOrderTimeout(orderId: ID): Promise<void> {
        try {
            const job = await this.orderTimeoutQueue.add(
                {
                    orderId,
                    createdAt: Date.now(),
                },
                {
                    // 延迟15分钟后执行
                    delay: this.TIMEOUT_DURATION_MS,
                    // 最大重试次数
                    retries: 2,
                },
            );

            Logger.info(
                `订单超时检查已调度 - 订单ID: ${orderId}, Job ID: ${job.id}, 延迟: ${this.TIMEOUT_DURATION_MS}ms`,
                this.loggerContext,
            );
        } catch (error) {
            Logger.error(
                `调度订单超时检查失败 - 订单ID: ${orderId}: ${(error as Error).message}`,
                this.loggerContext,
            );
            throw error;
        }
    }

    /**
     * 处理订单超时
     * 检查订单是否已支付，未支付则自动取消并回退库存
     * @param orderId - 订单ID
     */
    async handleTimeout(orderId: ID): Promise<void> {
        Logger.info(`开始处理订单超时检查 - 订单ID: ${orderId}`, this.loggerContext);

        try {
            // 获取管理员上下文用于内部操作
            const ctx = await this.createInternalContext();

            // 查询订单当前状态
            const order = await this.orderService.findOne(ctx, orderId);

            if (!order) {
                Logger.warn(`订单不存在，跳过超时处理 - 订单ID: ${orderId}`, this.loggerContext);
                return;
            }

            Logger.info(
                `订单状态检查 - 订单: ${order.code}, 当前状态: ${order.state}`,
                this.loggerContext,
            );

            // 判断订单是否已支付
            // 已支付的状态包括: PaymentAuthorized(已授权), PaymentSettled(已结算)
            // 已取消或已完成的状态不需要处理
            if (
                order.state === OrderState.PaymentAuthorized ||
                order.state === OrderState.PaymentSettled ||
                order.state === OrderState.Cancelled ||
                order.state === OrderState.Fulfilled ||
                order.state === OrderState.Shipped ||
                order.state === OrderState.Delivered
            ) {
                Logger.info(
                    `订单无需取消 - 订单: ${order.code}, 状态: ${order.state}`,
                    this.loggerContext,
                );
                return;
            }

            // 订单仍处于待支付状态（AddingItems或ArrangingPayment），执行取消
            if (
                order.state === OrderState.AddingItems ||
                order.state === OrderState.ArrangingPayment
            ) {
                Logger.info(`订单超时未支付，执行自动取消 - 订单: ${order.code}`, this.loggerContext);

                // 1. 回退库存
                await this.restoreStock(ctx, order);

                // 2. 取消订单
                const result = await this.orderService.cancelOrder(ctx, {
                    orderId,
                    // 取消原因
                    reason: '订单超时未支付，系统自动取消',
                });

                if (result?.__typename === 'Order') {
                    Logger.info(
                        `订单自动取消成功 - 订单: ${order.code}, 库存已回退`,
                        this.loggerContext,
                    );
                } else {
                    Logger.warn(
                        `订单取消结果异常 - 订单: ${order.code}, 结果: ${JSON.stringify(result)}`,
                        this.loggerContext,
                    );
                }

                // 3. TODO: 发送超时取消通知（可通过EventBus或消息服务）
                // await this.notificationService.sendOrderCancelledNotification(order);
            }
        } catch (error) {
            Logger.error(
                `处理订单超时失败 - 订单ID: ${orderId}: ${(error as Error).message}`,
                this.loggerContext,
            );
            // 抛出错误让JobQueue进行重试
            throw error;
        }
    }

    /**
     * 回退订单库存
     * 取消订单时需要将占用的库存释放回商品库存
     * @param ctx - 请求上下文
     * @param order - 订单实体
     */
    private async restoreStock(ctx: RequestContext, order: Order): Promise<void> {
        Logger.info(`开始回退库存 - 订单: ${order.code}`, this.loggerContext);

        try {
            // 遍历订单中的所有行项，回退库存
            for (const line of order.lines) {
                const variant = line.productVariant;
                const quantity = line.quantity;

                Logger.info(
                    `回退库存 - 商品变体: ${variant.name}, 数量: ${quantity}`,
                    this.loggerContext,
                );

                // 通过StockMovementService释放库存
                // 创建Release类型库存变动，释放已分配的库存
                await this.stockMovementService.createStockMovementsForOrder(ctx, order);

                // TODO: 如果有独立的库存锁定机制，还需要释放锁定库存
                // await this.inventoryService.releaseStock(variant.id, quantity);
            }

            Logger.info(`库存回退完成 - 订单: ${order.code}`, this.loggerContext);
        } catch (error) {
            Logger.error(
                `库存回退失败 - 订单: ${order.code}: ${(error as Error).message}`,
                this.loggerContext,
            );
            // 库存回退失败仍然继续取消订单，避免订单长时间挂起
            // 但应记录错误以便后续人工处理
        }
    }

    /**
     * 创建内部操作上下文
     * 用于无需用户登录的系统级操作
     * @returns 管理员权限的请求上下文
     */
    private async createInternalContext(): Promise<RequestContext> {
        // 创建系统级上下文，具有管理员权限
        return RequestContext.deserialize({
            channel: { id: 1, token: 'default' } as any,
            languageCode: 'zh_Hans',
            apiType: 'admin',
            // 系统用户ID
            authorizedAsOwnerOnly: false,
            session: {
                id: 'system-session',
                activeOrderId: null,
                activeChannelId: 1,
            } as any,
            isAuthorized: true,
        });
    }
}
