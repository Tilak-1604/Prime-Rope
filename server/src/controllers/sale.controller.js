import * as saleService from '../services/sale.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { formatDateDDMMYYYY } from '../utils/date.js';

export const createSale = asyncHandler(async (req, res) => {
  const { sale, duplicateWarning } = await saleService.createSale(
    req.validated.body
  );

  res.status(201).json(
    new ApiResponse(
      201,
      sale,
      duplicateWarning
        ? 'Sale created (similar entry already exists for this date)'
        : 'Sale created successfully',
      { duplicateWarning }
    )
  );
});

export const listSales = asyncHandler(async (req, res) => {
  const { records, pagination, summary } = await saleService.listSales(
    req.validated.query
  );

  res.status(200).json(
    new ApiResponse(200, records, 'Sales fetched successfully', {
      pagination,
      summary,
    })
  );
});

export const getSaleSummary = asyncHandler(async (req, res) => {
  const summary = await saleService.getSaleSummary(req.validated.query);

  res
    .status(200)
    .json(new ApiResponse(200, summary, 'Sale summary fetched successfully'));
});

export const getSaleSuggestions = asyncHandler(async (_req, res) => {
  const suggestions = await saleService.getSaleSuggestions();

  res
    .status(200)
    .json(
      new ApiResponse(200, suggestions, 'Sale suggestions fetched successfully')
    );
});

export const getSaleById = asyncHandler(async (req, res) => {
  const sale = await saleService.getSaleById(req.params.id);

  res.status(200).json(new ApiResponse(200, sale, 'Sale fetched successfully'));
});

export const updateSale = asyncHandler(async (req, res) => {
  const { sale, duplicateWarning } = await saleService.updateSale(
    req.params.id,
    req.validated.body
  );

  res.status(200).json(
    new ApiResponse(
      200,
      sale,
      duplicateWarning
        ? 'Sale updated (similar entry already exists for this date)'
        : 'Sale updated successfully',
      { duplicateWarning }
    )
  );
});

export const deleteSale = asyncHandler(async (req, res) => {
  const deleted = await saleService.deleteSale(req.params.id);

  res
    .status(200)
    .json(new ApiResponse(200, deleted, 'Sale deleted successfully'));
});

export const exportSales = asyncHandler(async (req, res) => {
  const buffer = await saleService.exportSalesExcel(req.validated.query);
  const dateStamp = formatDateDDMMYYYY(new Date()).replace(/\//g, '-');

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="sales-${dateStamp}.xlsx"`
  );
  res.status(200).send(buffer);
});
