/**
 * ============================================================================
 * 模块名: 自定义实体注册
 * 作者: Campus Mall Team
 * 创建日期: 2024-01-15
 * 描述: 注册所有自定义TypeORM实体，供Vendure配置引用
 * 注意: 此文件作为实体入口，各插件的具体实体定义在对应插件目录中
 * ============================================================================
 */

// 后续各插件会导出自己的实体，在此统一注册到Vendure配置中
// M4: Student, ParentStudentBinding (student-plugin)
// M5: PickupPoint (pickup-point-plugin)
// M6: Coupon, CustomerCoupon (wechat-pay-plugin 或独立模块)
// M7: PointRecord, PointRule (wechat-mp-plugin 或独立模块)

/**
 * 自定义实体列表占位
 * 各Milestone完成后，将对应实体添加到此数组
 */
export const customEntities: Array<new (...args: any[]) => any> = [];
