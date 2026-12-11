import * as karigarService from '../services/karigar.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listWithdrawals = asyncHandler(async (req, res) => {
  const { records, pagination, summary } =
    await karigarService.listWithdrawals(req.validated.query);

  res.status(200).json(
    new ApiResponse(200, records, 'Withdrawals fetched successfully', {
      pagination,
      summary,
    })
  );
});

export const createWithdrawal = asyncHandler(async (req, res) => {
  const { withdrawal, meta } = await karigarService.createWithdrawal(
    req.validated.body
  );

  res.status(201).json(
    new ApiResponse(
      201,
      withdrawal,
      meta.exceedsPendingBalance
        ? 'Withdrawal recorded as advance paid (exceeds pending balance)'
        : 'Withdrawal recorded successfully',
      meta
    )
  );
});

export const getWithdrawalById = asyncHandler(async (req, res) => {
  const withdrawal = await karigarService.getWithdrawalById(req.params.id);

  res
    .status(200)
    .json(new ApiResponse(200, withdrawal, 'Withdrawal fetched successfully'));
});

export const updateWithdrawal = asyncHandler(async (req, res) => {
  const { withdrawal, meta } = await karigarService.updateWithdrawal(
    req.params.id,
    req.validated.body
  );

  res.status(200).json(
    new ApiResponse(
      200,
      withdrawal,
      meta.exceedsPendingBalance
        ? 'Withdrawal updated (exceeds pending balance — advance paid)'
        : 'Withdrawal updated successfully',
      meta
    )
  );
});

export const deleteWithdrawal = asyncHandler(async (req, res) => {
  const deleted = await karigarService.deleteWithdrawal(req.params.id);

  res
    .status(200)
    .json(new ApiResponse(200, deleted, 'Withdrawal deleted successfully'));
});
