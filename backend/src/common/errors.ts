/**
 * 自定义错误类
 */
export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;

  constructor(message: string, statusCode: number = 500, isOperational: boolean = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;

    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * 业务错误
 */
export class BusinessError extends AppError {
  constructor(message: string) {
    super(message, 400);
  }
}

/**
 * 未授权错误
 */
export class UnauthorizedError extends AppError {
  constructor(message: string = '未授权，请先登录') {
    super(message, 401);
  }
}

/**
 * 禁止访问错误
 */
export class ForbiddenError extends AppError {
  constructor(message: string = '没有权限访问该资源') {
    super(message, 403);
  }
}

/**
 * 未找到错误
 */
export class NotFoundError extends AppError {
  constructor(message: string = '资源不存在') {
    super(message, 404);
  }
}

/**
 * 验证错误
 */
export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 422);
  }
}

/**
 * 租户错误
 */
export class TenantError extends AppError {
  constructor(message: string) {
    super(message, 403);
  }
}

/**
 * 租户已过期错误
 */
export class TenantExpiredError extends TenantError {
  constructor(message: string = '租户订阅已过期，请续费') {
    super(message);
  }
}

/**
 * 租户已停用错误
 */
export class TenantSuspendedError extends TenantError {
  constructor(message: string = '租户已被停用') {
    super(message);
  }
}

/**
 * 超出限制错误
 */
export class LimitExceededError extends AppError {
  constructor(message: string) {
    super(message, 429);
  }
}
