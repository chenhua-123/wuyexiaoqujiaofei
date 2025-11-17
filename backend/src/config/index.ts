import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

export const config = {
  // 应用配置
  app: {
    env: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT || '3000', 10),
    apiPrefix: process.env.API_PREFIX || '/api/v1',
  },

  // 数据库配置
  database: {
    url: process.env.DATABASE_URL || '',
  },

  // Redis配置
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
    db: parseInt(process.env.REDIS_DB || '0', 10),
  },

  // JWT配置
  jwt: {
    secret: process.env.JWT_SECRET || 'default-secret-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  },

  // 微信支付配置
  wechatPay: {
    appId: process.env.WECHAT_PAY_APP_ID || '',
    mchId: process.env.WECHAT_PAY_MCH_ID || '',
    apiV3Key: process.env.WECHAT_PAY_API_V3_KEY || '',
    serialNo: process.env.WECHAT_PAY_SERIAL_NO || '',
    privateKeyPath: process.env.WECHAT_PAY_PRIVATE_KEY_PATH || '',
    notifyUrl: process.env.WECHAT_PAY_NOTIFY_URL || '',
  },

  // 支付宝配置
  alipay: {
    appId: process.env.ALIPAY_APP_ID || '',
    privateKey: process.env.ALIPAY_PRIVATE_KEY || '',
    publicKey: process.env.ALIPAY_PUBLIC_KEY || '',
    gateway: process.env.ALIPAY_GATEWAY || 'https://openapi.alipay.com/gateway.do',
    notifyUrl: process.env.ALIPAY_NOTIFY_URL || '',
    returnUrl: process.env.ALIPAY_RETURN_URL || '',
  },

  // 腾讯云COS配置
  cos: {
    secretId: process.env.COS_SECRET_ID || '',
    secretKey: process.env.COS_SECRET_KEY || '',
    bucket: process.env.COS_BUCKET || '',
    region: process.env.COS_REGION || 'ap-guangzhou',
  },

  // 腾讯云短信配置
  sms: {
    secretId: process.env.SMS_SECRET_ID || '',
    secretKey: process.env.SMS_SECRET_KEY || '',
    appId: process.env.SMS_APP_ID || '',
    signName: process.env.SMS_SIGN_NAME || '物业管理系统',
    templateId: process.env.SMS_TEMPLATE_ID || '',
  },

  // 邮件配置
  mail: {
    host: process.env.MAIL_HOST || 'smtp.qq.com',
    port: parseInt(process.env.MAIL_PORT || '465', 10),
    secure: process.env.MAIL_SECURE === 'true',
    user: process.env.MAIL_USER || '',
    password: process.env.MAIL_PASSWORD || '',
    from: process.env.MAIL_FROM || '物业管理系统',
  },

  // 文件上传配置
  upload: {
    maxSize: parseInt(process.env.UPLOAD_MAX_SIZE || '10485760', 10), // 10MB
    allowedTypes: (process.env.UPLOAD_ALLOWED_TYPES || 'image/jpeg,image/png,image/jpg').split(','),
    uploadDir: path.join(__dirname, '../../uploads'),
  },

  // SaaS订阅价格配置（单位：分）
  subscription: {
    prices: {
      BASIC: parseInt(process.env.SUBSCRIPTION_PRICE_BASIC || '29900', 10), // 299元
      PROFESSIONAL: parseInt(process.env.SUBSCRIPTION_PRICE_PROFESSIONAL || '59900', 10), // 599元
      ENTERPRISE: parseInt(process.env.SUBSCRIPTION_PRICE_ENTERPRISE || '129900', 10), // 1299元
    },
    limits: {
      BASIC: { maxCommunities: 1, maxHouseholds: 500, maxUsers: 10 },
      PROFESSIONAL: { maxCommunities: 5, maxHouseholds: 2000, maxUsers: 50 },
      ENTERPRISE: { maxCommunities: 999, maxHouseholds: 999999, maxUsers: 500 },
    },
  },

  // 欠费配置
  overdue: {
    suspendDays: parseInt(process.env.OVERDUE_SUSPEND_DAYS || '3', 10),
    deleteDays: parseInt(process.env.OVERDUE_DELETE_DAYS || '30', 10),
  },

  // 日志配置
  log: {
    level: process.env.LOG_LEVEL || 'info',
    filePath: process.env.LOG_FILE_PATH || './logs',
  },

  // CORS配置
  cors: {
    origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3001', 'http://localhost:3002'],
  },

  // 限流配置
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15分钟
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
  },
};

export default config;
