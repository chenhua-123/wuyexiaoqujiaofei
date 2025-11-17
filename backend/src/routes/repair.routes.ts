import { Router, Request, Response } from 'express';
import { RepairService } from '../modules/repair/repair.service';
import { ResponseUtil } from '../common/utils';
import { asyncHandler } from '../middleware/errorHandler';
import { authenticate, requireAdmin } from '../middleware/auth';
import { checkTenantStatus } from '../middleware/tenant';
import { validate, validatePagination, commonRules } from '../middleware/validator';
import Joi from 'joi';
import { RepairCategory, Priority, RepairStatus } from '@prisma/client';

const router = Router();

// 所有路由都需要认证和租户检查
router.use(authenticate);
router.use(checkTenantStatus);

/**
 * 创建报修
 */
router.post(
  '/',
  validate({
    body: Joi.object({
      communityId: commonRules.id,
      householdId: commonRules.id,
      category: Joi.string()
        .valid(...Object.values(RepairCategory))
        .required(),
      title: Joi.string().required(),
      description: Joi.string().required(),
      location: Joi.string().required(),
      images: Joi.array().items(Joi.string()).optional(),
      contactName: Joi.string().required(),
      contactPhone: commonRules.phone,
      priority: Joi.string()
        .valid(...Object.values(Priority))
        .optional(),
      appointmentTime: commonRules.date.optional(),
    }),
  }),
  asyncHandler(async (req: Request, res: Response) => {
    const repair = await RepairService.createRepair({
      tenantId: req.user!.tenantId,
      ...req.body,
    });
    res.json(ResponseUtil.success(repair, '报修成功'));
  })
);

/**
 * 获取报修列表
 */
router.get(
  '/',
  validatePagination,
  asyncHandler(async (req: Request, res: Response) => {
    const { page, pageSize, status, category, communityId, householdId, keyword, startDate, endDate } = req.query;

    const result = await RepairService.getRepairList({
      tenantId: req.user!.tenantId,
      page: Number(page),
      pageSize: Number(pageSize),
      status: status as RepairStatus,
      category: category as RepairCategory,
      communityId: communityId as string,
      householdId: householdId as string,
      keyword: keyword as string,
      startDate: startDate ? new Date(startDate as string) : undefined,
      endDate: endDate ? new Date(endDate as string) : undefined,
    });

    res.json(ResponseUtil.paginate(result.list, result.total, result.page, result.pageSize));
  })
);

/**
 * 获取报修详情
 */
router.get(
  '/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const repair = await RepairService.getRepairById(req.params.id, req.user!.tenantId);
    res.json(ResponseUtil.success(repair));
  })
);

/**
 * 派单
 */
router.post(
  '/:id/assign',
  requireAdmin,
  validate({
    body: Joi.object({
      assignedToId: commonRules.id,
    }),
  }),
  asyncHandler(async (req: Request, res: Response) => {
    const repair = await RepairService.assignRepair(
      req.params.id,
      req.user!.tenantId,
      req.body.assignedToId,
      req.user!.id,
      req.user!.username
    );
    res.json(ResponseUtil.success(repair, '派单成功'));
  })
);

/**
 * 接单
 */
router.post(
  '/:id/accept',
  asyncHandler(async (req: Request, res: Response) => {
    const repair = await RepairService.acceptRepair(
      req.params.id,
      req.user!.tenantId,
      req.user!.id,
      req.user!.username
    );
    res.json(ResponseUtil.success(repair, '接单成功'));
  })
);

/**
 * 开始处理
 */
router.post(
  '/:id/start',
  asyncHandler(async (req: Request, res: Response) => {
    const repair = await RepairService.startRepair(
      req.params.id,
      req.user!.tenantId,
      req.user!.id,
      req.user!.username
    );
    res.json(ResponseUtil.success(repair, '已开始处理'));
  })
);

/**
 * 完成工单
 */
router.post(
  '/:id/complete',
  validate({
    body: Joi.object({
      solution: Joi.string().required(),
      completionImages: Joi.array().items(Joi.string()).optional(),
      cost: Joi.number().optional(),
    }),
  }),
  asyncHandler(async (req: Request, res: Response) => {
    const repair = await RepairService.completeRepair(
      req.params.id,
      req.user!.tenantId,
      req.body,
      req.user!.id,
      req.user!.username
    );
    res.json(ResponseUtil.success(repair, '工单已完成'));
  })
);

/**
 * 关闭工单
 */
router.post(
  '/:id/close',
  asyncHandler(async (req: Request, res: Response) => {
    const repair = await RepairService.closeRepair(
      req.params.id,
      req.user!.tenantId,
      req.user!.id,
      req.user!.username
    );
    res.json(ResponseUtil.success(repair, '工单已关闭'));
  })
);

/**
 * 取消工单
 */
router.post(
  '/:id/cancel',
  validate({
    body: Joi.object({
      reason: Joi.string().required(),
    }),
  }),
  asyncHandler(async (req: Request, res: Response) => {
    const repair = await RepairService.cancelRepair(
      req.params.id,
      req.user!.tenantId,
      req.body.reason,
      req.user!.id,
      req.user!.username
    );
    res.json(ResponseUtil.success(repair, '工单已取消'));
  })
);

/**
 * 评价工单
 */
router.post(
  '/:id/rate',
  validate({
    body: Joi.object({
      rating: Joi.number().integer().min(1).max(5).required(),
      feedback: Joi.string().optional(),
    }),
  }),
  asyncHandler(async (req: Request, res: Response) => {
    const repair = await RepairService.rateRepair(
      req.params.id,
      req.user!.tenantId,
      req.body.rating,
      req.body.feedback
    );
    res.json(ResponseUtil.success(repair, '评价成功'));
  })
);

/**
 * 获取报修统计
 */
router.get(
  '/stats/overview',
  asyncHandler(async (req: Request, res: Response) => {
    const stats = await RepairService.getRepairStats(
      req.user!.tenantId,
      req.query.communityId as string
    );
    res.json(ResponseUtil.success(stats));
  })
);

export default router;
