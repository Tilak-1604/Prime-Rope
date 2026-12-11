import * as karigarService from '../services/karigar.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { formatDateDDMMYYYY } from '../utils/date.js';

export const getKarigarSummary = asyncHandler(async (req, res) => {
  const summary = await karigarService.getKarigarSummary(req.validated.query);

  res
    .status(200)
    .json(
      new ApiResponse(200, summary, 'Karigar summary fetched successfully')
    );
});

export const getKarigarIncome = asyncHandler(async (req, res) => {
  const { records, pagination, summary } =
    await karigarService.getKarigarIncome(req.validated.query);

  res.status(200).json(
    new ApiResponse(200, records, 'Karigar income history fetched successfully', {
      pagination,
      summary,
    })
  );
});

export const getKarigarLedger = asyncHandler(async (req, res) => {
  const { records, pagination, overall, period } =
    await karigarService.getKarigarLedger(req.validated.query);

  res.status(200).json(
    new ApiResponse(200, records, 'Karigar ledger fetched successfully', {
      pagination,
      overall,
      period,
    })
  );
});

export const exportKarigar = asyncHandler(async (req, res) => {
  const buffer = await karigarService.exportKarigarExcel(req.validated.query);
  const dateStamp = formatDateDDMMYYYY(new Date()).replace(/\//g, '-');
  const tab = req.validated.query.tab || 'ledger';

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="karigar-${tab}-${dateStamp}.xlsx"`
  );
  res.status(200).send(buffer);
});
