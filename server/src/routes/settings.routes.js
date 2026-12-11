import { Router } from 'express';
import * as settingsController from '../controllers/settings.controller.js';
import { validate } from '../middleware/validate.js';
import { updatePreferenceSchema } from '../validators/backup.validator.js';

const router = Router();

router.get('/', settingsController.getSettings);
router.patch(
  '/preferences',
  validate({ body: updatePreferenceSchema }),
  settingsController.updatePreferences
);

export default router;
