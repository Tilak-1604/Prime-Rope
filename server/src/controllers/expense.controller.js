import * as expenseService from '../services/expense.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { formatDateDDMMYYYY } from '../utils/date.js';

export const createExpense = asyncHandler(async (req, res) => {
  const { expense, duplicateWarning } = await expenseService.createExpense(
    req.validated.body
  );

  res.status(201).json(
    new ApiResponse(
      201,
      expense,
      duplicateWarning
        ? 'Expense created (similar entry already exists for this date)'
        : 'Expense created successfully',
      { duplicateWarning }
    )
  );
});

export const listExpenses = asyncHandler(async (req, res) => {
  const { records, pagination, summary } = await expenseService.listExpenses(
    req.validated.query
  );

  res.status(200).json(
    new ApiResponse(200, records, 'Expenses fetched successfully', {
      pagination,
      summary,
    })
  );
});

export const getExpenseSummary = asyncHandler(async (req, res) => {
  const summary = await expenseService.getExpenseSummary(req.validated.query);

  res
    .status(200)
    .json(new ApiResponse(200, summary, 'Expense summary fetched successfully'));
});

export const getExpenseSuggestions = asyncHandler(async (_req, res) => {
  const suggestions = await expenseService.getExpenseSuggestions();

  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        suggestions,
        'Expense suggestions fetched successfully'
      )
    );
});

export const getExpenseById = asyncHandler(async (req, res) => {
  const expense = await expenseService.getExpenseById(req.params.id);

  res
    .status(200)
    .json(new ApiResponse(200, expense, 'Expense fetched successfully'));
});

export const updateExpense = asyncHandler(async (req, res) => {
  const { expense, duplicateWarning } = await expenseService.updateExpense(
    req.params.id,
    req.validated.body
  );

  res.status(200).json(
    new ApiResponse(
      200,
      expense,
      duplicateWarning
        ? 'Expense updated (similar entry already exists for this date)'
        : 'Expense updated successfully',
      { duplicateWarning }
    )
  );
});

export const deleteExpense = asyncHandler(async (req, res) => {
  const deleted = await expenseService.deleteExpense(req.params.id);

  res
    .status(200)
    .json(new ApiResponse(200, deleted, 'Expense deleted successfully'));
});

export const exportExpenses = asyncHandler(async (req, res) => {
  const buffer = await expenseService.exportExpensesExcel(req.validated.query);
  const dateStamp = formatDateDDMMYYYY(new Date()).replace(/\//g, '-');

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="expenses-${dateStamp}.xlsx"`
  );
  res.status(200).send(buffer);
});
