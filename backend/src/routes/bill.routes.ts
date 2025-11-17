import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { checkTenantStatus } from '../middleware/tenant';

const router = Router();

router.use(authenticate);
router.use(checkTenantStatus);

// TODO: 实现账单管理路由
// - POST / - 创建账单
// - GET / - 获取账单列表
// - GET /:id - 获取账单详情
// - PUT /:id - 更新账单
// - POST /:id/send-reminder - 发送催缴通知

export default router;
