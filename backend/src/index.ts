import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { config } from './config';
import { logger } from './common/logger';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import routes from './routes';

// 创建Express应用
const app: Application = express();

// 安全中间件
app.use(helmet());

// CORS配置
app.use(
  cors({
    origin: config.cors.origin,
    credentials: true,
  })
);

// 请求体解析
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 压缩响应
app.use(compression());

// 限流配置
const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: '请求过于频繁，请稍后再试',
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(limiter);

// 健康检查
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: Date.now(),
    env: config.app.env,
  });
});

// API路由
app.use(config.app.apiPrefix, routes);

// 404处理
app.use(notFoundHandler);

// 错误处理
app.use(errorHandler);

// 启动服务器
const PORT = config.app.port;

app.listen(PORT, () => {
  logger.info(`
    ╔═══════════════════════════════════════╗
    ║   物业管理SaaS系统服务启动成功          ║
    ╠═══════════════════════════════════════╣
    ║   环境: ${config.app.env.padEnd(30)}║
    ║   端口: ${PORT.toString().padEnd(30)}║
    ║   API前缀: ${config.app.apiPrefix.padEnd(26)}║
    ╚═══════════════════════════════════════╝
  `);
});

// 优雅退出
process.on('SIGTERM', () => {
  logger.info('收到SIGTERM信号，正在关闭服务器...');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('收到SIGINT信号，正在关闭服务器...');
  process.exit(0);
});

export default app;
