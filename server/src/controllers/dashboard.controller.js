import * as dashboardService from '../services/dashboard.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getDashboardSummary = asyncHandler(async (req, res) => {
  const data = await dashboardService.getDashboardSummary(req.validated.query);
  res
    .status(200)
    .json(new ApiResponse(200, data, 'Dashboard summary fetched successfully'));
});

export const getDashboardTrends = asyncHandler(async (req, res) => {
  const data = await dashboardService.getDashboardTrends(req.validated.query);
  res
    .status(200)
    .json(new ApiResponse(200, data, 'Dashboard trends fetched successfully'));
});

export const getDashboardExpenseBreakdown = asyncHandler(async (req, res) => {
  const data = await dashboardService.getDashboardExpenseBreakdown(
    req.validated.query
  );
  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        data,
        'Dashboard expense breakdown fetched successfully'
      )
    );
});

export const getDashboardRecentTransactions = asyncHandler(async (req, res) => {
  const data = await dashboardService.getDashboardRecentTransactions(
    req.validated.query
  );
  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        data,
        'Recent transactions fetched successfully'
      )
    );
});
