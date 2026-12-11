import { Router } from 'express';
import {
  createGstParty,
  deleteGstParty,
  listGstParties,
  updateGstParty,
} from '../controllers/gstParty.controller.js';
import { validate, validateObjectId } from '../middleware/validate.js';
import {
  createGstPartySchema,
  updateGstPartySchema,
} from '../validators/gstParty.validator.js';

const router = Router();

router.get('/', listGstParties);
router.post('/', validate({ body: createGstPartySchema }), createGstParty);
router.patch(
  '/:id',
  validateObjectId('id'),
  validate({ body: updateGstPartySchema }),
  updateGstParty
);
router.delete('/:id', validateObjectId('id'), deleteGstParty);

export default router;
