import { Request, Response, NextFunction } from 'express';
import { prisma } from '../common/database';
import { CacheService } from '../common/redis';
import { TenantStatus } from '@prisma/client';
import {
  TenantError,
  TenantExpiredError,
  TenantSuspendedError,
  NotFoundError,
} from '../common/errors';
import { logger } from '../common/logger';

/**
 * 租户状态检查中间件
 * 检查租户是否存在、是否过期、是否被停用
 */
export const checkTenantStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tenantId = req.tenantId || req.user?.tenantId;

    if (!tenantId) {
      return next(new TenantError('缺少租户信息'));
    }

    // 尝试从缓存获取租户信息
    const cacheKey = `tenant:${tenantId}`;
    let tenant = await CacheService.get<any>(cacheKey);

    if (!tenant) {
      // 从数据库获取租户信息
      tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        select: {
          id: true,
          name: true,
          code: true,
          status: true,
          subscriptionStatus: true,
          subscriptionEnd: true,
          maxCommunities: true,
          maxHouseholds: true,
          maxUsers: true,
        },
      });

      if (!tenant) {
        return next(new NotFoundError('租户不存在'));
      }

      // 缓存租户信息（5分钟）
      await CacheService.set(cacheKey, tenant, 300);
    }

    // 检查租户状态
    if (tenant.status === TenantStatus.DELETED) {
      logger.warn(`租户已删除: ${tenantId}`);
      return next(new TenantError('租户已删除'));
    }

    if (tenant.status === TenantStatus.SUSPENDED) {
      logger.warn(`租户已停用: ${tenantId}`);
      return next(new TenantSuspendedError('您的账户已被停用，请联系客服'));
    }

    if (tenant.status === TenantStatus.EXPIRED) {
      logger.warn(`租户已过期: ${tenantId}`);
      return next(new TenantExpiredError('您的订阅已过期，请及时续费'));
    }

    // 检查订阅状态
    if (tenant.subscriptionEnd && new Date(tenant.subscriptionEnd) < new Date()) {
      logger.warn(`租户订阅已过期: ${tenantId}, 过期时间: ${tenant.subscriptionEnd}`);

      // 更新租户状态为已过期
      await prisma.tenant.update({
        where: { id: tenantId },
        data: { status: TenantStatus.EXPIRED },
      });

      // 清除缓存
      await CacheService.del(cacheKey);

      return next(new TenantExpiredError('您的订阅已过期，请及时续费'));
    }

    // 将租户信息附加到请求对象
    req.tenant = tenant;

    next();
  } catch (error) {
    logger.error('租户状态检查失败:', error);
    next(error);
  }
};

/**
 * 租户限制检查中间件工厂
 */
export const checkTenantLimit = (resourceType: 'communities' | 'households' | 'users') => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const tenant = req.tenant;

      if (!tenant) {
        return next(new TenantError('缺少租户信息'));
      }

      // 获取当前资源数量
      let currentCount = 0;
      let maxLimit = 0;

      switch (resourceType) {
        case 'communities':
          currentCount = await prisma.community.count({
            where: { tenantId: tenant.id },
          });
          maxLimit = tenant.maxCommunities;
          break;

        case 'households':
          currentCount = await prisma.household.count({
            where: { tenantId: tenant.id },
          });
          maxLimit = tenant.maxHouseholds;
          break;

        case 'users':
          currentCount = await prisma.user.count({
            where: { tenantId: tenant.id },
          });
          maxLimit = tenant.maxUsers;
          break;
      }

      // 检查是否超出限制
      if (currentCount >= maxLimit) {
        const resourceNames = {
          communities: '小区',
          households: '住户',
          users: '用户',
        };

        return next(
          new TenantError(
            `已达到${resourceNames[resourceType]}数量上限（${maxLimit}个），请升级套餐`
          )
        );
      }

      next();
    } catch (error) {
      logger.error('租户限制检查失败:', error);
      next(error);
    }
  };
};

/**
 * 租户数据隔离中间件
 * 自动在查询中添加租户过滤条件
 */
export const tenantDataIsolation = (req: Request, res: Response, next: NextFunction) => {
  const tenantId = req.tenantId || req.user?.tenantId;

  if (!tenantId) {
    return next(new TenantError('缺少租户信息'));
  }

  // 将租户ID附加到请求参数、查询参数和请求体
  req.params.tenantId = tenantId;
  req.query.tenantId = tenantId;

  if (req.body && typeof req.body === 'object') {
    req.body.tenantId = tenantId;
  }

  next();
};

// 扩展Express Request类型
declare global {
  namespace Express {
    interface Request {
      tenant?: {
        id: string;
        name: string;
        code: string;
        status: TenantStatus;
        maxCommunities: number;
        maxHouseholds: number;
        maxUsers: number;
      };
    }
  }
}
