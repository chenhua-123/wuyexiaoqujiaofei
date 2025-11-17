import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { ValidationError } from '../common/errors';

/**
 * 请求验证中间件
 */
export const validate = (schema: {
  body?: Joi.ObjectSchema;
  query?: Joi.ObjectSchema;
  params?: Joi.ObjectSchema;
}) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const errors: string[] = [];

    // 验证请求体
    if (schema.body) {
      const { error } = schema.body.validate(req.body, { abortEarly: false });
      if (error) {
        errors.push(...error.details.map((detail) => detail.message));
      }
    }

    // 验证查询参数
    if (schema.query) {
      const { error } = schema.query.validate(req.query, { abortEarly: false });
      if (error) {
        errors.push(...error.details.map((detail) => detail.message));
      }
    }

    // 验证路径参数
    if (schema.params) {
      const { error } = schema.params.validate(req.params, { abortEarly: false });
      if (error) {
        errors.push(...error.details.map((detail) => detail.message));
      }
    }

    if (errors.length > 0) {
      return next(new ValidationError(errors.join('; ')));
    }

    next();
  };
};

/**
 * 分页参数验证
 */
export const validatePagination = (req: Request, res: Response, next: NextFunction) => {
  const page = parseInt(req.query.page as string) || 1;
  const pageSize = parseInt(req.query.pageSize as string) || 10;

  if (page < 1) {
    return next(new ValidationError('页码必须大于0'));
  }

  if (pageSize < 1 || pageSize > 100) {
    return next(new ValidationError('每页数量必须在1-100之间'));
  }

  req.query.page = page.toString();
  req.query.pageSize = pageSize.toString();

  next();
};

/**
 * 常用验证规则
 */
export const commonRules = {
  // ID验证
  id: Joi.string().uuid().required().messages({
    'string.guid': 'ID格式不正确',
    'any.required': 'ID不能为空',
  }),

  // 手机号验证
  phone: Joi.string()
    .pattern(/^1[3-9]\d{9}$/)
    .required()
    .messages({
      'string.pattern.base': '手机号格式不正确',
      'any.required': '手机号不能为空',
    }),

  // 邮箱验证
  email: Joi.string().email().messages({
    'string.email': '邮箱格式不正确',
  }),

  // 密码验证
  password: Joi.string().min(6).max(20).required().messages({
    'string.min': '密码长度至少为6位',
    'string.max': '密码长度不能超过20位',
    'any.required': '密码不能为空',
  }),

  // 用户名验证
  username: Joi.string().min(3).max(20).required().messages({
    'string.min': '用户名长度至少为3位',
    'string.max': '用户名长度不能超过20位',
    'any.required': '用户名不能为空',
  }),

  // 日期验证
  date: Joi.date().iso().messages({
    'date.format': '日期格式不正确',
  }),

  // 分页参数
  pagination: {
    page: Joi.number().integer().min(1).default(1),
    pageSize: Joi.number().integer().min(1).max(100).default(10),
  },
};
