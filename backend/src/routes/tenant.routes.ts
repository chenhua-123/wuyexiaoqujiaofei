import { Router, Request, Response } from 'express';
import { TenantService } from '../modules/tenant/tenant.service';
import { ResponseUtil } from '../common/utils';
import { asyncHandler } from '../middleware/errorHandler';
import { authenticate, requireSuperAdmin } from '../middleware/auth';
import { validate, validatePagination, commonRules } from '../middleware/validator';
import Joi from 'joi';
import { SubscriptionPlan, TenantStatus } from '@prisma/client';

const router = Router();

/**
 * 创建租户（平台管理员）
 */
router.post(
  '/',
  authenticate,
  requireSuperAdmin,
  validate({
    body: Joi.object({
      name: Joi.string().required(),
      contactPerson: Joi.string().required(),
      contactPhone: commonRules.phone,
      contactEmail: commonRules.email.optional(),
      subscriptionPlan: Joi.string()
        .valid(...Object.values(SubscriptionPlan))
        .required(),
    }),
  }),
  asyncHandler(async (req: Request, res: Response) => {
    const tenant = await TenantService.createTenant(req.body);
    res.json(ResponseUtil.success(tenant, '租户创建成功'));
  })
);

/**
 * 获取租户列表（平台管理员）
 */
router.get(
  '/',
  authenticate,
  requireSuperAdmin,
  validatePagination,
  asyncHandler(async (req: Request, res: Response) => {
    const { page, pageSize, keyword, status } = req.query;

    const result = await TenantService.getTenantList({
      page: Number(page),
      pageSize: Number(pageSize),
      keyword: keyword as string,
      status: status as TenantStatus,
    });

    res.json(ResponseUtil.paginate(result.list, result.total, result.page, result.pageSize));
  })
);

/**
 * 获取租户详情
 */
router.get(
  '/:id',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const tenant = await TenantService.getTenantById(req.params.id);
    res.json(ResponseUtil.success(tenant));
  })
);

/**
 * 更新租户信息
 */
router.put(
  '/:id',
  authenticate,
  validate({
    body: Joi.object({
      name: Joi.string().optional(),
      contactPerson: Joi.string().optional(),
      contactPhone: commonRules.phone.optional(),
      contactEmail: commonRules.email.optional(),
      logo: Joi.string().optional(),
      description: Joi.string().optional(),
    }),
  }),
  asyncHandler(async (req: Request, res: Response) => {
    const tenant = await TenantService.updateTenant(req.params.id, req.body);
    res.json(ResponseUtil.success(tenant, '更新成功'));
  })
);

/**
 * 升级/降级套餐
 */
router.post(
  '/:id/change-plan',
  authenticate,
  requireSuperAdmin,
  validate({
    body: Joi.object({
      plan: Joi.string()
        .valid(...Object.values(SubscriptionPlan))
        .required(),
    }),
  }),
  asyncHandler(async (req: Request, res: Response) => {
    const tenant = await TenantService.changePlan(req.params.id, req.body.plan);
    res.json(ResponseUtil.success(tenant, '套餐变更成功'));
  })
);

/**
 * 续费
 */
router.post(
  '/:id/renew',
  authenticate,
  validate({
    body: Joi.object({
      months: Joi.number().integer().min(1).max(12).default(1),
    }),
  }),
  asyncHandler(async (req: Request, res: Response) => {
    const tenant = await TenantService.renewSubscription(req.params.id, req.body.months);
    res.json(ResponseUtil.success(tenant, '续费成功'));
  })
);

/**
 * 停用租户
 */
router.post(
  '/:id/suspend',
  authenticate,
  requireSuperAdmin,
  validate({
    body: Joi.object({
      reason: Joi.string().required(),
    }),
  }),
  asyncHandler(async (req: Request, res: Response) => {
    const tenant = await TenantService.suspendTenant(req.params.id, req.body.reason);
    res.json(ResponseUtil.success(tenant, '租户已停用'));
  })
);

/**
 * 恢复租户
 */
router.post(
  '/:id/activate',
  authenticate,
  requireSuperAdmin,
  asyncHandler(async (req: Request, res: Response) => {
    const tenant = await TenantService.activateTenant(req.params.id);
    res.json(ResponseUtil.success(tenant, '租户已恢复'));
  })
);

/**
 * 获取租户统计
 */
router.get(
  '/:id/stats',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const stats = await TenantService.getTenantStats(req.params.id);
    res.json(ResponseUtil.success(stats));
  })
);

/**
 * 检查租户限制
 */
router.get(
  '/:id/limits/:type',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const limit = await TenantService.checkLimit(
      req.params.id,
      req.params.type as any
    );
    res.json(ResponseUtil.success(limit));
  })
);

export default router;
