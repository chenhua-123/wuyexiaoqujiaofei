import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { checkTenantStatus } from '../middleware/tenant';

const router = Router();

router.use(authenticate);
router.use(checkTenantStatus);

// TODO: 实现住户管理路由
// - POST / - 创建住户
// - GET / - 获取住户列表
// - GET /:id - 获取住户详情
// - PUT /:id - 更新住户
// - DELETE /:id - 删除住户

export default router;
