import { Router } from 'express';
import * as withdrawalController from '../controllers/withdrawal.controller.js';
import { validate, validateObjectId } from '../middleware/validate.js';
import {
  createWithdrawalSchema,
  listWithdrawalQuerySchema,
  updateWithdrawalSchema,
} from '../validators/withdrawal.validator.js';

const router = Router();

router
  .route('/')
  .get(
    validate({ query: listWithdrawalQuerySchema }),
    withdrawalController.listWithdrawals
  )
  .post(
    validate({ body: createWithdrawalSchema }),
    withdrawalController.createWithdrawal
  );

router
  .route('/:id')
  .get(validateObjectId('id'), withdrawalController.getWithdrawalById)
  .patch(
    validateObjectId('id'),
    validate({ body: updateWithdrawalSchema }),
    withdrawalController.updateWithdrawal
  )
  .delete(validateObjectId('id'), withdrawalController.deleteWithdrawal);

export default router;
