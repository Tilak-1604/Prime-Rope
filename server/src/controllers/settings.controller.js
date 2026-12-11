import * as backupService from '../services/backup.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { formatDateDDMMYYYY } from '../utils/date.js';

export const getSettings = asyncHandler(async (_req, res) => {
  const data = await backupService.getSettingsOverview();
  res
    .status(200)
    .json(new ApiResponse(200, data, 'Settings fetched successfully'));
});

export const updatePreferences = asyncHandler(async (req, res) => {
  const data = await backupService.updatePreferences(req.validated.body);
  res
    .status(200)
    .json(new ApiResponse(200, data, 'Preferences updated successfully'));
});

export const exportBackup = asyncHandler(async (_req, res) => {
  const backup = await backupService.buildBackupPayload();
  const dateStamp = formatDateDDMMYYYY(new Date()).replace(/\//g, '-');

  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="business-hisab-backup-${dateStamp}.json"`
  );
  res.status(200).send(JSON.stringify(backup, null, 2));
});

export const validateBackup = asyncHandler(async (req, res) => {
  const preview = backupService.validateAndPreviewBackup(req.body);
  res
    .status(200)
    .json(new ApiResponse(200, preview, 'Backup file validated successfully'));
});

export const restoreBackup = asyncHandler(async (req, res) => {
  const result = await backupService.restoreBackup(req.validated.body);
  res
    .status(200)
    .json(new ApiResponse(200, result, 'Backup restored successfully'));
});
