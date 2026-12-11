import { apiClient } from './api';
import { formatDateDDMMYYYY } from '@/utils/format';

export async function fetchSettings() {
  return apiClient.get('/settings');
}

export async function updateBusinessPreferences(payload) {
  return apiClient.patch('/settings/preferences', payload);
}

export async function downloadJsonBackup() {
  const blob = await apiClient.get('/backup/export', {
    responseType: 'blob',
    timeout: 60000,
  });

  if (blob?.type && blob.type.includes('application/json') === false && blob.size === 0) {
    throw new Error('Received empty backup file');
  }

  const dateStamp = formatDateDDMMYYYY(new Date()).replace(/\//g, '-');
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `business-hisab-backup-${dateStamp}.json`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export async function validateBackupFile(backupJson) {
  return apiClient.post('/backup/validate', backupJson);
}

export async function restoreBackupFile(payload) {
  return apiClient.post('/backup/restore', payload, { timeout: 60000 });
}
