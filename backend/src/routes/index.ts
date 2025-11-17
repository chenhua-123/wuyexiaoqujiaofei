import { Router } from 'express';
import authRoutes from './auth.routes';
import tenantRoutes from './tenant.routes';
import repairRoutes from './repair.routes';
import paymentRoutes from './payment.routes';
import billRoutes from './bill.routes';
import householdRoutes from './household.routes';
import communityRoutes from './community.routes';
import userRoutes from './user.routes';
import meterRoutes from './meter.routes';
import statsRoutes from './stats.routes';

const router = Router();

// 认证路由（无需token）
router.use('/auth', authRoutes);

// 租户管理路由
router.use('/tenants', tenantRoutes);

// 用户管理路由
router.use('/users', userRoutes);

// 小区管理路由
router.use('/communities', communityRoutes);

// 住户管理路由
router.use('/households', householdRoutes);

// 报修管理路由
router.use('/repairs', repairRoutes);

// 账单管理路由
router.use('/bills', billRoutes);

// 支付管理路由
router.use('/payments', paymentRoutes);

// 抄表管理路由
router.use('/meters', meterRoutes);

// 统计分析路由
router.use('/stats', statsRoutes);

export default router;
