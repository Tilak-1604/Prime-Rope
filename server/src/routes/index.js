import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import authRoutes from './auth.routes.js';
import healthRoutes from './health.routes.js';
import purchaseRoutes from './purchase.routes.js';
import expenseRoutes from './expense.routes.js';
import saleRoutes from './sale.routes.js';
import karigarRoutes from './karigar.routes.js';
import withdrawalRoutes from './withdrawal.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import reportRoutes from './report.routes.js';
import settingsRoutes from './settings.routes.js';
import backupRoutes from './backup.routes.js';
import gstPartyRoutes from './gstParty.routes.js';

const router = Router();

// Public routes
router.use('/health', healthRoutes);
router.use('/auth', authRoutes);

// Protected single-owner business routes
router.use(requireAuth);
router.use('/purchases', purchaseRoutes);
router.use('/expenses', expenseRoutes);
router.use('/sales', saleRoutes);
router.use('/karigar', karigarRoutes);
router.use('/labour', karigarRoutes);
router.use('/withdrawals', withdrawalRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/reports', reportRoutes);
router.use('/settings', settingsRoutes);
router.use('/backup', backupRoutes);
router.use('/gst-parties', gstPartyRoutes);

export default router;
