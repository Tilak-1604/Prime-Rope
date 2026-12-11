import * as purchaseService from '../services/purchase.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { formatDateDDMMYYYY } from '../utils/date.js';

export const createPurchase = asyncHandler(async (req, res) => {
  const { purchase, duplicateWarning } = await purchaseService.createPurchase(
    req.validated.body
  );

  res.status(201).json(
    new ApiResponse(
      201,
      purchase,
      duplicateWarning
        ? 'Purchase created (similar entry already exists for this date)'
        : 'Purchase created successfully',
      { duplicateWarning }
    )
  );
});

export const listPurchases = asyncHandler(async (req, res) => {
  const { records, pagination, summary } = await purchaseService.listPurchases(
    req.validated.query
  );

  res.status(200).json(
    new ApiResponse(200, records, 'Purchases fetched successfully', {
      pagination,
      summary,
    })
  );
});

export const getPurchaseSummary = asyncHandler(async (req, res) => {
  const summary = await purchaseService.getPurchaseSummary(
    req.validated.query
  );

  res
    .status(200)
    .json(new ApiResponse(200, summary, 'Purchase summary fetched successfully'));
});

export const getPurchaseSuggestions = asyncHandler(async (_req, res) => {
  const suggestions = await purchaseService.getPurchaseSuggestions();

  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        suggestions,
        'Purchase suggestions fetched successfully'
      )
    );
});

export const getPurchaseById = asyncHandler(async (req, res) => {
  const purchase = await purchaseService.getPurchaseById(req.params.id);

  res
    .status(200)
    .json(new ApiResponse(200, purchase, 'Purchase fetched successfully'));
});

export const updatePurchase = asyncHandler(async (req, res) => {
  const { purchase, duplicateWarning } = await purchaseService.updatePurchase(
    req.params.id,
    req.validated.body
  );

  res.status(200).json(
    new ApiResponse(
      200,
      purchase,
      duplicateWarning
        ? 'Purchase updated (similar entry already exists for this date)'
        : 'Purchase updated successfully',
      { duplicateWarning }
    )
  );
});

export const deletePurchase = asyncHandler(async (req, res) => {
  const deleted = await purchaseService.deletePurchase(req.params.id);

  res
    .status(200)
    .json(new ApiResponse(200, deleted, 'Purchase deleted successfully'));
});

export const exportPurchases = asyncHandler(async (req, res) => {
  const buffer = await purchaseService.exportPurchasesExcel(
    req.validated.query
  );
  const dateStamp = formatDateDDMMYYYY(new Date()).replace(/\//g, '-');

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="purchases-${dateStamp}.xlsx"`
  );
  res.status(200).send(buffer);
});
