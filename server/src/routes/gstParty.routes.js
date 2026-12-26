import { Router } from 'express';
import {
  createGstParty,
  createPartyPayment,
  deleteGstParty,
  deletePartyPayment,
  getGstPartyDetail,
  listGstParties,
  updateGstParty,
  updatePartyPayment,
} from '../controllers/gstParty.controller.js';
import { validate, validateObjectId } from '../middleware/validate.js';
import {
  createGstPartySchema,
  createPartyPaymentSchema,
  updateGstPartySchema,
  updatePartyPaymentSchema,
} from '../validators/gstParty.validator.js';

const router = Router();

router.get('/', listGstParties);
router.post('/', validate({ body: createGstPartySchema }), createGstParty);

router.get('/:id', validateObjectId('id'), getGstPartyDetail);
router.patch(
  '/:id',
  validateObjectId('id'),
  validate({ body: updateGstPartySchema }),
  updateGstParty
);
router.delete('/:id', validateObjectId('id'), deleteGstParty);

router.post(
  '/:id/payments',
  validateObjectId('id'),
  validate({ body: createPartyPaymentSchema }),
  createPartyPayment
);
router.patch(
  '/:id/payments/:paymentId',
  validateObjectId('id'),
  validateObjectId('paymentId'),
  validate({ body: updatePartyPaymentSchema }),
  updatePartyPayment
);
router.delete(
  '/:id/payments/:paymentId',
  validateObjectId('id'),
  validateObjectId('paymentId'),
  deletePartyPayment
);

export default router;
