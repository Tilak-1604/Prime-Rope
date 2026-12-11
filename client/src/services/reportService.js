import { apiClient } from './api';
import { formatDateDDMMYYYY } from '@/utils/format';

function cleanQueryParams(params = {}) {
  const cleaned = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

export async function fetchReportPreview(params = {}) {
  return apiClient.get('/reports/preview', {
    params: cleanQueryParams(params),
  });
}

export async function exportReportExcel(params = {}) {
  const blob = await apiClient.get('/reports/export', {
    params: cleanQueryParams(params),
    responseType: 'blob',
    timeout: 60000,
  });

  // Handle JSON error payload returned inside a Blob if server responded with error
  if (blob?.type && blob.type.includes('application/json')) {
    const text = await blob.text();
    const parsed = JSON.parse(text);
    throw new Error(parsed?.message || 'Failed to export report');
  }

  const reportType = params.reportType || 'overall_business';
  const dateStamp = formatDateDDMMYYYY(new Date()).replace(/\//g, '-');
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `report-${reportType}-${dateStamp}.xlsx`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
