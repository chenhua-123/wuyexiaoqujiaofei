import { Request, Response, NextFunction } from 'express';
import { AppError } from '../common/errors';
import { logger } from '../common/logger';
import { config } from '../config';

/**
 * 全局错误处理中间件
 */
export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
  // 记录错误日志
  logger.error('错误:', {
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    ip: req.ip,
    user: req.user?.id,
    tenant: req.tenantId,
  });

  // 处理已知错误
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      code: err.statusCode,
      message: err.message,
      timestamp: Date.now(),
    });
  }

  // 处理Prisma错误
  if (err.name === 'PrismaClientKnownRequestError') {
    const prismaError = err as any;

    // 唯一约束冲突
    if (prismaError.code === 'P2002') {
      return res.status(409).json({
        code: 409,
        message: '数据已存在，违反唯一性约束',
        timestamp: Date.now(),
      });
    }

    // 外键约束失败
    if (prismaError.code === 'P2003') {
      return res.status(400).json({
        code: 400,
        message: '关联数据不存在',
        timestamp: Date.now(),
      });
    }

    // 记录未找到
    if (prismaError.code === 'P2025') {
      return res.status(404).json({
        code: 404,
        message: '记录不存在',
        timestamp: Date.now(),
      });
    }
  }

  // 处理验证错误
  if (err.name === 'ValidationError') {
    return res.status(422).json({
      code: 422,
      message: err.message,
      timestamp: Date.now(),
    });
  }

  // 处理JWT错误
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      code: 401,
      message: '无效的访问令牌',
      timestamp: Date.now(),
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      code: 401,
      message: '访问令牌已过期',
      timestamp: Date.now(),
    });
  }

  // 未知错误
  const statusCode = 500;
  const message = config.app.env === 'production' ? '服务器内部错误' : err.message;

  res.status(statusCode).json({
    code: statusCode,
    message,
    ...(config.app.env === 'development' && { stack: err.stack }),
    timestamp: Date.now(),
  });
};

/**
 * 404错误处理
 */
export const notFoundHandler = (req: Request, res: Response) => {
  res.status(404).json({
    code: 404,
    message: `路径 ${req.path} 不存在`,
    timestamp: Date.now(),
  });
};

/**
 * 异步错误包装器
 */
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
