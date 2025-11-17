import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { checkTenantStatus } from '../middleware/tenant';

const router = Router();

router.use(authenticate);
router.use(checkTenantStatus);

// TODO: 实现用户管理路由
// - POST / - 创建用户
// - GET / - 获取用户列表
// - GET /:id - 获取用户详情
// - PUT /:id - 更新用户
// - DELETE /:id - 删除用户

export default router;
