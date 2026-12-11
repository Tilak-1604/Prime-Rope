import { GstParty } from '../models/GstParty.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { buildSearchFilter } from '../utils/queryBuilder.js';

export const listGstParties = asyncHandler(async (req, res) => {
  const searchFilter = buildSearchFilter(req.query.search, [
    'partyName',
    'gstNumber',
    'address',
  ]);
  const filter = searchFilter || {};
  const records = await GstParty.find(filter).sort({ partyName: 1, createdAt: -1 });

  res
    .status(200)
    .json(
      new ApiResponse(200, { records }, 'GST parties fetched successfully')
    );
});

export const createGstParty = asyncHandler(async (req, res) => {
  const party = await GstParty.create(req.body);
  res
    .status(201)
    .json(new ApiResponse(201, party.toJSON(), 'GST party added successfully'));
});

export const updateGstParty = asyncHandler(async (req, res) => {
  const party = await GstParty.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!party) {
    throw new ApiError(404, 'GST party not found');
  }
  res
    .status(200)
    .json(
      new ApiResponse(200, party.toJSON(), 'GST party updated successfully')
    );
});

export const deleteGstParty = asyncHandler(async (req, res) => {
  const deleted = await GstParty.findByIdAndDelete(req.params.id);
  if (!deleted) {
    throw new ApiError(404, 'GST party not found');
  }
  res
    .status(200)
    .json(new ApiResponse(200, deleted.toJSON(), 'GST party deleted successfully'));
});
