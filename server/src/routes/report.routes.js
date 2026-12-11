import { Router } from 'express';
import * as reportController from '../controllers/report.controller.js';
import { validate } from '../middleware/validate.js';
import { reportQuerySchema } from '../validators/report.validator.js';

const router = Router();

router.get(
  '/preview',
  validate({ query: reportQuerySchema }),
  reportController.getReportPreview
);
router.get(
  '/export',
  validate({ query: reportQuerySchema }),
  reportController.exportReport
);

export default router;
