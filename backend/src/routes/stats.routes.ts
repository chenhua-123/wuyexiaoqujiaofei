import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { checkTenantStatus } from '../middleware/tenant';

const router = Router();

router.use(authenticate);
router.use(checkTenantStatus);

// TODO: 实现统计分析路由
// - GET /overview - 总览
// - GET /repair - 报修统计
// - GET /payment - 缴费统计
// - GET /bill - 账单统计

export default router;
