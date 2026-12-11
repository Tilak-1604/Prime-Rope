import { Router } from 'express';
import * as settingsController from '../controllers/settings.controller.js';
import { validate } from '../middleware/validate.js';
import { restoreRequestSchema } from '../validators/backup.validator.js';

const router = Router();

router.get('/export', settingsController.exportBackup);
router.post('/validate', settingsController.validateBackup);
router.post(
  '/restore',
  validate({ body: restoreRequestSchema }),
  settingsController.restoreBackup
);

export default router;
