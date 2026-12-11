import { Router } from 'express';
import * as karigarController from '../controllers/karigar.controller.js';
import { validate } from '../middleware/validate.js';
import {
  karigarIncomeQuerySchema,
  karigarLedgerQuerySchema,
} from '../validators/withdrawal.validator.js';

const router = Router();

router.get(
  '/summary',
  validate({ query: karigarLedgerQuerySchema }),
  karigarController.getKarigarSummary
);
router.get(
  '/income',
  validate({ query: karigarIncomeQuerySchema }),
  karigarController.getKarigarIncome
);
router.get(
  '/ledger',
  validate({ query: karigarLedgerQuerySchema }),
  karigarController.getKarigarLedger
);
router.get(
  '/export',
  validate({ query: karigarLedgerQuerySchema }),
  karigarController.exportKarigar
);

export default router;
