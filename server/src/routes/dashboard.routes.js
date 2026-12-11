import { Router } from 'express';
import * as dashboardController from '../controllers/dashboard.controller.js';
import { validate } from '../middleware/validate.js';
import { dashboardQuerySchema } from '../validators/dashboard.validator.js';

const router = Router();

router.get(
  '/summary',
  validate({ query: dashboardQuerySchema }),
  dashboardController.getDashboardSummary
);
router.get(
  '/trends',
  validate({ query: dashboardQuerySchema }),
  dashboardController.getDashboardTrends
);
router.get(
  '/expense-breakdown',
  validate({ query: dashboardQuerySchema }),
  dashboardController.getDashboardExpenseBreakdown
);
router.get(
  '/recent-transactions',
  validate({ query: dashboardQuerySchema }),
  dashboardController.getDashboardRecentTransactions
);

export default router;
