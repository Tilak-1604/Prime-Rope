import * as reportService from '../services/report.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { formatDateDDMMYYYY } from '../utils/date.js';

export const getReportPreview = asyncHandler(async (req, res) => {
  const data = await reportService.getReportPreview(req.validated.query);
  res
    .status(200)
    .json(new ApiResponse(200, data, 'Report preview generated successfully'));
});

export const exportReport = asyncHandler(async (req, res) => {
  const buffer = await reportService.exportReportExcel(req.validated.query);
  const dateStamp = formatDateDDMMYYYY(new Date()).replace(/\//g, '-');
  const reportType = req.validated.query.reportType || 'overall_business';

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="report-${reportType}-${dateStamp}.xlsx"`
  );
  res.status(200).send(buffer);
});
