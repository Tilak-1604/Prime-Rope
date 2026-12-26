import * as gstPartyService from '../services/gstParty.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listGstParties = asyncHandler(async (req, res) => {
  const result = await gstPartyService.listGstParties({
    search: req.query.search,
  });

  res
    .status(200)
    .json(new ApiResponse(200, result, 'GST parties fetched successfully'));
});

export const getGstPartyDetail = asyncHandler(async (req, res) => {
  const detail = await gstPartyService.getGstPartyDetail(req.params.id);

  res
    .status(200)
    .json(new ApiResponse(200, detail, 'Party ledger fetched successfully'));
});

export const createGstParty = asyncHandler(async (req, res) => {
  const party = await gstPartyService.createGstParty(req.validated.body);
  res
    .status(201)
    .json(new ApiResponse(201, party, 'GST party added successfully'));
});

export const updateGstParty = asyncHandler(async (req, res) => {
  const party = await gstPartyService.updateGstParty(
    req.params.id,
    req.validated.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, party, 'GST party updated successfully'));
});

export const deleteGstParty = asyncHandler(async (req, res) => {
  const deleted = await gstPartyService.deleteGstParty(req.params.id);
  res
    .status(200)
    .json(new ApiResponse(200, deleted, 'GST party deleted successfully'));
});

export const createPartyPayment = asyncHandler(async (req, res) => {
  const payment = await gstPartyService.createPartyPayment(
    req.params.id,
    req.validated.body
  );
  res
    .status(201)
    .json(new ApiResponse(201, payment, 'Payment entry added successfully'));
});

export const updatePartyPayment = asyncHandler(async (req, res) => {
  const payment = await gstPartyService.updatePartyPayment(
    req.params.id,
    req.params.paymentId,
    req.validated.body
  );
  res
    .status(200)
    .json(new ApiResponse(200, payment, 'Payment entry updated successfully'));
});

export const deletePartyPayment = asyncHandler(async (req, res) => {
  const deleted = await gstPartyService.deletePartyPayment(
    req.params.id,
    req.params.paymentId
  );
  res
    .status(200)
    .json(new ApiResponse(200, deleted, 'Payment entry deleted successfully'));
});
