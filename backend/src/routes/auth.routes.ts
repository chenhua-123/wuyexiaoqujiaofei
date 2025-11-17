import { Router, Request, Response, NextFunction } from 'express';
import { AuthService } from '../modules/auth/auth.service';
import { ResponseUtil } from '../common/utils';
import { asyncHandler } from '../middleware/errorHandler';
import { validate, commonRules } from '../middleware/validator';
import { authenticate } from '../middleware/auth';
import Joi from 'joi';

const router = Router();

/**
 * 用户注册
 */
router.post(
  '/register',
  validate({
    body: Joi.object({
      tenantId: commonRules.id,
      username: commonRules.username,
      password: commonRules.password,
      realName: Joi.string().required(),
      phone: commonRules.phone,
      email: commonRules.email.optional(),
    }),
  }),
  asyncHandler(async (req: Request, res: Response) => {
    const user = await AuthService.register(req.body);
    res.json(ResponseUtil.success(user, '注册成功'));
  })
);

/**
 * 用户登录
 */
router.post(
  '/login',
  validate({
    body: Joi.object({
      username: commonRules.username,
      password: commonRules.password,
      tenantCode: Joi.string().optional(),
    }),
  }),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await AuthService.login(req.body);
    res.json(ResponseUtil.success(result, '登录成功'));
  })
);

/**
 * 刷新令牌
 */
router.post(
  '/refresh',
  validate({
    body: Joi.object({
      refreshToken: Joi.string().required(),
    }),
  }),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await AuthService.refreshToken(req.body.refreshToken);
    res.json(ResponseUtil.success(result));
  })
);

/**
 * 获取当前用户信息
 */
router.get(
  '/profile',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const user = await AuthService.getUserProfile(req.user!.id);
    res.json(ResponseUtil.success(user));
  })
);

/**
 * 更新用户信息
 */
router.put(
  '/profile',
  authenticate,
  validate({
    body: Joi.object({
      realName: Joi.string().optional(),
      phone: commonRules.phone.optional(),
      email: commonRules.email.optional(),
      avatar: Joi.string().optional(),
    }),
  }),
  asyncHandler(async (req: Request, res: Response) => {
    const user = await AuthService.updateProfile(req.user!.id, req.body);
    res.json(ResponseUtil.success(user, '更新成功'));
  })
);

/**
 * 修改密码
 */
router.post(
  '/change-password',
  authenticate,
  validate({
    body: Joi.object({
      oldPassword: commonRules.password,
      newPassword: commonRules.password,
    }),
  }),
  asyncHandler(async (req: Request, res: Response) => {
    await AuthService.changePassword(
      req.user!.id,
      req.body.oldPassword,
      req.body.newPassword
    );
    res.json(ResponseUtil.success(null, '密码修改成功'));
  })
);

/**
 * 登出
 */
router.post('/logout', authenticate, (req: Request, res: Response) => {
  // 客户端清除token即可
  res.json(ResponseUtil.success(null, '登出成功'));
});

export default router;
