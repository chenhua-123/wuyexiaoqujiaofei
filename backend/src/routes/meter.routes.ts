import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { checkTenantStatus } from '../middleware/tenant';

const router = Router();

router.use(authenticate);
router.use(checkTenantStatus);

// TODO: 实现抄表管理路由
// - POST / - 创建抄表记录
// - GET / - 获取抄表记录列表
// - GET /:id - 获取抄表记录详情
// - POST /batch - 批量抄表

export default router;
