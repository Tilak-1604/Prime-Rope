import { Router } from 'express';
import * as purchaseController from '../controllers/purchase.controller.js';
import { validate, validateObjectId } from '../middleware/validate.js';
import {
  createPurchaseSchema,
  listPurchaseQuerySchema,
  updatePurchaseSchema,
} from '../validators/purchase.validator.js';

const router = Router();

// Static routes MUST be registered before dynamic /:id routes
router.get(
  '/summary',
  validate({ query: listPurchaseQuerySchema }),
  purchaseController.getPurchaseSummary
);
router.get('/suggestions', purchaseController.getPurchaseSuggestions);
router.get(
  '/export',
  validate({ query: listPurchaseQuerySchema }),
  purchaseController.exportPurchases
);

router
  .route('/')
  .get(
    validate({ query: listPurchaseQuerySchema }),
    purchaseController.listPurchases
  )
  .post(
    validate({ body: createPurchaseSchema }),
    purchaseController.createPurchase
  );

router
  .route('/:id')
  .get(validateObjectId('id'), purchaseController.getPurchaseById)
  .patch(
    validateObjectId('id'),
    validate({ body: updatePurchaseSchema }),
    purchaseController.updatePurchase
  )
  .delete(validateObjectId('id'), purchaseController.deletePurchase);

export default router;
