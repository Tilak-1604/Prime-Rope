import { Router } from 'express';
import * as expenseController from '../controllers/expense.controller.js';
import { validate, validateObjectId } from '../middleware/validate.js';
import {
  createExpenseSchema,
  listExpenseQuerySchema,
  updateExpenseSchema,
} from '../validators/expense.validator.js';

const router = Router();

// Static routes MUST be registered before dynamic /:id routes
router.get(
  '/summary',
  validate({ query: listExpenseQuerySchema }),
  expenseController.getExpenseSummary
);
router.get('/suggestions', expenseController.getExpenseSuggestions);
router.get(
  '/export',
  validate({ query: listExpenseQuerySchema }),
  expenseController.exportExpenses
);

router
  .route('/')
  .get(
    validate({ query: listExpenseQuerySchema }),
    expenseController.listExpenses
  )
  .post(
    validate({ body: createExpenseSchema }),
    expenseController.createExpense
  );

router
  .route('/:id')
  .get(validateObjectId('id'), expenseController.getExpenseById)
  .patch(
    validateObjectId('id'),
    validate({ body: updateExpenseSchema }),
    expenseController.updateExpense
  )
  .delete(validateObjectId('id'), expenseController.deleteExpense);

export default router;
