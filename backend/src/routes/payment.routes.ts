import { Router, Request, Response } from 'express';
import { PaymentService } from '../modules/payment/payment.service';
import { ResponseUtil } from '../common/utils';
import { asyncHandler } from '../middleware/errorHandler';
import { authenticate, optionalAuth } from '../middleware/auth';
import { checkTenantStatus } from '../middleware/tenant';
import { validate, validatePagination, commonRules } from '../middleware/validator';
import Joi from 'joi';
import { PaymentMethod } from '@prisma/client';

const router = Router();

/**
 * 创建支付订单
 */
router.post(
  '/',
  authenticate,
  checkTenantStatus,
  validate({
    body: Joi.object({
      householdId: commonRules.id,
      billId: commonRules.id.optional(),
      amount: Joi.number().positive().required(),
      paymentMethod: Joi.string()
        .valid(...Object.values(PaymentMethod))
        .required(),
      paymentChannel: Joi.string().optional(),
    }),
  }),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await PaymentService.createPayment({
      tenantId: req.user!.tenantId,
      ...req.body,
    });
    res.json(ResponseUtil.success(result, '支付订单创建成功'));
  })
);

/**
 * 获取支付列表
 */
router.get(
  '/',
  authenticate,
  checkTenantStatus,
  validatePagination,
  asyncHandler(async (req: Request, res: Response) => {
    const { page, pageSize, householdId, status, paymentMethod, startDate, endDate } = req.query;

    const result = await PaymentService.getPaymentList({
      tenantId: req.user!.tenantId,
      page: Number(page),
      pageSize: Number(pageSize),
      householdId: householdId as string,
      status: status as any,
      paymentMethod: paymentMethod as any,
      startDate: startDate ? new Date(startDate as string) : undefined,
      endDate: endDate ? new Date(endDate as string) : undefined,
    });

    res.json(ResponseUtil.paginate(result.list, result.total, result.page, result.pageSize));
  })
);

/**
 * 获取支付详情
 */
router.get(
  '/:id',
  authenticate,
  checkTenantStatus,
  asyncHandler(async (req: Request, res: Response) => {
    const payment = await PaymentService.getPaymentById(req.params.id, req.user!.tenantId);
    res.json(ResponseUtil.success(payment));
  })
);

/**
 * 查询支付状态
 */
router.get(
  '/:id/status',
  authenticate,
  checkTenantStatus,
  asyncHandler(async (req: Request, res: Response) => {
    const payment = await PaymentService.queryPaymentStatus(req.params.id, req.user!.tenantId);
    res.json(ResponseUtil.success(payment));
  })
);

/**
 * 微信支付回调
 */
router.post(
  '/wechat/notify',
  asyncHandler(async (req: Request, res: Response) => {
    // TODO: 处理微信支付回调
    // 1. 验证签名
    // 2. 解密数据
    // 3. 更新支付状态

    res.json({ code: 'SUCCESS', message: '成功' });
  })
);

/**
 * 支付宝支付回调
 */
router.post(
  '/alipay/notify',
  asyncHandler(async (req: Request, res: Response) => {
    // TODO: 处理支付宝回调
    // 1. 验证签名
    // 2. 更新支付状态

    res.send('success');
  })
);

/**
 * 退款
 */
router.post(
  '/:id/refund',
  authenticate,
  checkTenantStatus,
  validate({
    body: Joi.object({
      amount: Joi.number().positive().optional(),
      reason: Joi.string().optional(),
    }),
  }),
  asyncHandler(async (req: Request, res: Response) => {
    const payment = await PaymentService.refundPayment(
      req.params.id,
      req.user!.tenantId,
      req.body.amount,
      req.body.reason
    );
    res.json(ResponseUtil.success(payment, '退款成功'));
  })
);

export default router;
