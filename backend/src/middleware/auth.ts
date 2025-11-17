import { Request, Response, NextFunction } from 'express';
import { JwtUtil } from '../common/utils';
import { UnauthorizedError, ForbiddenError } from '../common/errors';
import { UserRole } from '@prisma/client';

// 扩展Express Request类型
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        tenantId: string;
        username: string;
        role: UserRole;
      };
      tenantId?: string;
    }
  }
}

/**
 * JWT认证中间件
 */
export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('缺少访问令牌');
    }

    const token = authHeader.substring(7);
    const payload = JwtUtil.verify(token);

    if (!payload) {
      throw new UnauthorizedError('访问令牌无效或已过期');
    }

    // 将用户信息附加到请求对象
    req.user = {
      id: payload.userId,
      tenantId: payload.tenantId,
      username: payload.username,
      role: payload.role,
    };

    req.tenantId = payload.tenantId;

    next();
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      next(error);
    } else {
      next(new UnauthorizedError('认证失败'));
    }
  }
};

/**
 * 权限检查中间件
 */
export const authorize = (...allowedRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new UnauthorizedError('未认证'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new ForbiddenError('没有权限执行此操作'));
    }

    next();
  };
};

/**
 * 超级管理员权限
 */
export const requireSuperAdmin = authorize(UserRole.SUPER_ADMIN);

/**
 * 管理员权限
 */
export const requireAdmin = authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN);

/**
 * 经理权限
 */
export const requireManager = authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER);

/**
 * 可选认证（不强制要求登录）
 */
export const optionalAuth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const payload = JwtUtil.verify(token);

      if (payload) {
        req.user = {
          id: payload.userId,
          tenantId: payload.tenantId,
          username: payload.username,
          role: payload.role,
        };
        req.tenantId = payload.tenantId;
      }
    }

    next();
  } catch (error) {
    // 忽略错误，继续处理请求
    next();
  }
};
