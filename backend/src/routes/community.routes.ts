import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { checkTenantStatus } from '../middleware/tenant';

const router = Router();

router.use(authenticate);
router.use(checkTenantStatus);

// TODO: 实现小区管理路由
// - POST / - 创建小区
// - GET / - 获取小区列表
// - GET /:id - 获取小区详情
// - PUT /:id - 更新小区
// - DELETE /:id - 删除小区

export default router;
