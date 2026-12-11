import { Router } from 'express';
import * as saleController from '../controllers/sale.controller.js';
import { validate, validateObjectId } from '../middleware/validate.js';
import {
  createSaleSchema,
  listSaleQuerySchema,
  updateSaleSchema,
} from '../validators/sale.validator.js';

const router = Router();

// Static routes MUST be registered before dynamic /:id routes
router.get(
  '/summary',
  validate({ query: listSaleQuerySchema }),
  saleController.getSaleSummary
);
router.get('/suggestions', saleController.getSaleSuggestions);
router.get(
  '/export',
  validate({ query: listSaleQuerySchema }),
  saleController.exportSales
);

router
  .route('/')
  .get(validate({ query: listSaleQuerySchema }), saleController.listSales)
  .post(validate({ body: createSaleSchema }), saleController.createSale);

router
  .route('/:id')
  .get(validateObjectId('id'), saleController.getSaleById)
  .patch(
    validateObjectId('id'),
    validate({ body: updateSaleSchema }),
    saleController.updateSale
  )
  .delete(validateObjectId('id'), saleController.deleteSale);

export default router;
