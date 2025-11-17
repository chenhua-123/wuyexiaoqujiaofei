import { prisma } from '../../common/database';
import { CacheService } from '../../common/redis';
import {
  Tenant,
  SubscriptionPlan,
  SubscriptionStatus,
  TenantStatus,
} from '@prisma/client';
import { CodeGenerator, DateUtil } from '../../common/utils';
import { BusinessError, NotFoundError } from '../../common/errors';
import { config } from '../../config';

export class TenantService {
  /**
   * 创建租户
   */
  static async createTenant(data: {
    name: string;
    contactPerson: string;
    contactPhone: string;
    contactEmail?: string;
    subscriptionPlan: SubscriptionPlan;
  }): Promise<Tenant> {
    const code = CodeGenerator.generateTenantCode();

    const planLimits = config.subscription.limits[data.subscriptionPlan];

    const now = new Date();
    const subscriptionEnd = DateUtil.addMonths(now, 1);

    const tenant = await prisma.tenant.create({
      data: {
        name: data.name,
        code,
        contactPerson: data.contactPerson,
        contactPhone: data.contactPhone,
        contactEmail: data.contactEmail,
        subscriptionPlan: data.subscriptionPlan,
        subscriptionStatus: SubscriptionStatus.ACTIVE,
        subscriptionStart: now,
        subscriptionEnd,
        maxCommunities: planLimits.maxCommunities,
        maxHouseholds: planLimits.maxHouseholds,
        maxUsers: planLimits.maxUsers,
        status: TenantStatus.ACTIVE,
      },
    });

    // 创建订阅记录
    await this.createSubscription(tenant.id, data.subscriptionPlan, now, subscriptionEnd);

    return tenant;
  }

  /**
   * 获取租户详情
   */
  static async getTenantById(tenantId: string): Promise<Tenant | null> {
    const cacheKey = `tenant:${tenantId}`;
    let tenant = await CacheService.get<Tenant>(cacheKey);

    if (!tenant) {
      tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
      });

      if (tenant) {
        await CacheService.set(cacheKey, tenant, 300);
      }
    }

    return tenant;
  }

  /**
   * 获取租户列表（平台管理员使用）
   */
  static async getTenantList(params: {
    page: number;
    pageSize: number;
    keyword?: string;
    status?: TenantStatus;
  }) {
    const { page, pageSize, keyword, status } = params;
    const skip = (page - 1) * pageSize;

    const where: any = {};

    if (keyword) {
      where.OR = [
        { name: { contains: keyword } },
        { code: { contains: keyword } },
        { contactPerson: { contains: keyword } },
        { contactPhone: { contains: keyword } },
      ];
    }

    if (status) {
      where.status = status;
    }

    const [total, list] = await Promise.all([
      prisma.tenant.count({ where }),
      prisma.tenant.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return { total, list, page, pageSize };
  }

  /**
   * 更新租户信息
   */
  static async updateTenant(
    tenantId: string,
    data: {
      name?: string;
      contactPerson?: string;
      contactPhone?: string;
      contactEmail?: string;
      logo?: string;
      description?: string;
    }
  ): Promise<Tenant> {
    const tenant = await prisma.tenant.update({
      where: { id: tenantId },
      data,
    });

    // 清除缓存
    await CacheService.del(`tenant:${tenantId}`);

    return tenant;
  }

  /**
   * 升级/降级订阅套餐
   */
  static async changePlan(tenantId: string, newPlan: SubscriptionPlan): Promise<Tenant> {
    const tenant = await this.getTenantById(tenantId);

    if (!tenant) {
      throw new NotFoundError('租户不存在');
    }

    const planLimits = config.subscription.limits[newPlan];

    const updatedTenant = await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        subscriptionPlan: newPlan,
        maxCommunities: planLimits.maxCommunities,
        maxHouseholds: planLimits.maxHouseholds,
        maxUsers: planLimits.maxUsers,
      },
    });

    // 清除缓存
    await CacheService.del(`tenant:${tenantId}`);

    return updatedTenant;
  }

  /**
   * 续费
   */
  static async renewSubscription(tenantId: string, months: number = 1): Promise<Tenant> {
    const tenant = await this.getTenantById(tenantId);

    if (!tenant) {
      throw new NotFoundError('租户不存在');
    }

    const now = new Date();
    let subscriptionEnd: Date;

    // 如果已过期，从现在开始计算
    if (tenant.subscriptionEnd && new Date(tenant.subscriptionEnd) < now) {
      subscriptionEnd = DateUtil.addMonths(now, months);
    } else {
      // 否则从当前结束时间延长
      subscriptionEnd = DateUtil.addMonths(new Date(tenant.subscriptionEnd), months);
    }

    const updatedTenant = await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        subscriptionEnd,
        subscriptionStatus: SubscriptionStatus.ACTIVE,
        status: TenantStatus.ACTIVE,
      },
    });

    // 创建订阅记录
    await this.createSubscription(
      tenantId,
      tenant.subscriptionPlan,
      tenant.subscriptionEnd || now,
      subscriptionEnd
    );

    // 清除缓存
    await CacheService.del(`tenant:${tenantId}`);

    return updatedTenant;
  }

  /**
   * 停用租户（欠费等）
   */
  static async suspendTenant(tenantId: string, reason: string): Promise<Tenant> {
    const tenant = await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        status: TenantStatus.SUSPENDED,
        subscriptionStatus: SubscriptionStatus.SUSPENDED,
        suspendedAt: new Date(),
        suspendReason: reason,
      },
    });

    // 清除缓存
    await CacheService.del(`tenant:${tenantId}`);

    return tenant;
  }

  /**
   * 恢复租户
   */
  static async activateTenant(tenantId: string): Promise<Tenant> {
    const tenant = await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        status: TenantStatus.ACTIVE,
        subscriptionStatus: SubscriptionStatus.ACTIVE,
        suspendedAt: null,
        suspendReason: null,
      },
    });

    // 清除缓存
    await CacheService.del(`tenant:${tenantId}`);

    return tenant;
  }

  /**
   * 删除租户（软删除）
   */
  static async deleteTenant(tenantId: string): Promise<void> {
    await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        status: TenantStatus.DELETED,
      },
    });

    // 清除缓存
    await CacheService.del(`tenant:${tenantId}`);
  }

  /**
   * 创建订阅记录
   */
  private static async createSubscription(
    tenantId: string,
    plan: SubscriptionPlan,
    startDate: Date,
    endDate: Date
  ) {
    const price = config.subscription.prices[plan];

    await prisma.subscription.create({
      data: {
        tenantId,
        plan,
        amount: price / 100, // 分转元
        startDate,
        endDate,
        status: SubscriptionStatus.ACTIVE,
      },
    });
  }

  /**
   * 检查租户限制
   */
  static async checkLimit(
    tenantId: string,
    resourceType: 'communities' | 'households' | 'users'
  ): Promise<{ current: number; max: number; canAdd: boolean }> {
    const tenant = await this.getTenantById(tenantId);

    if (!tenant) {
      throw new NotFoundError('租户不存在');
    }

    let current = 0;
    let max = 0;

    switch (resourceType) {
      case 'communities':
        current = await prisma.community.count({ where: { tenantId } });
        max = tenant.maxCommunities;
        break;
      case 'households':
        current = await prisma.household.count({ where: { tenantId } });
        max = tenant.maxHouseholds;
        break;
      case 'users':
        current = await prisma.user.count({ where: { tenantId } });
        max = tenant.maxUsers;
        break;
    }

    return {
      current,
      max,
      canAdd: current < max,
    };
  }

  /**
   * 获取租户统计信息
   */
  static async getTenantStats(tenantId: string) {
    const [
      communitiesCount,
      householdsCount,
      usersCount,
      repairsCount,
      pendingRepairsCount,
      unpaidBillsCount,
      unpaidBillsAmount,
    ] = await Promise.all([
      prisma.community.count({ where: { tenantId } }),
      prisma.household.count({ where: { tenantId } }),
      prisma.user.count({ where: { tenantId } }),
      prisma.repair.count({ where: { tenantId } }),
      prisma.repair.count({ where: { tenantId, status: 'PENDING' } }),
      prisma.bill.count({ where: { tenantId, status: 'UNPAID' } }),
      prisma.bill.aggregate({
        where: { tenantId, status: 'UNPAID' },
        _sum: { amount: true },
      }),
    ]);

    return {
      communities: communitiesCount,
      households: householdsCount,
      users: usersCount,
      repairs: repairsCount,
      pendingRepairs: pendingRepairsCount,
      unpaidBills: unpaidBillsCount,
      unpaidBillsAmount: unpaidBillsAmount._sum.amount || 0,
    };
  }
}
