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

export async function fetchKarigarSummary(params = {}) {
  return apiClient.get('/karigar/summary', { params: cleanQueryParams(params) });
}

export async function fetchKarigarIncome(params = {}) {
  return apiClient.get('/karigar/income', { params: cleanQueryParams(params) });
}

export async function fetchKarigarLedger(params = {}) {
  return apiClient.get('/karigar/ledger', { params: cleanQueryParams(params) });
}

export async function fetchWithdrawals(params = {}) {
  return apiClient.get('/withdrawals', { params: cleanQueryParams(params) });
}

export async function createWithdrawal(payload) {
  return apiClient.post('/withdrawals', payload);
}

export async function updateWithdrawal(id, payload) {
  return apiClient.patch(`/withdrawals/${id}`, payload);
}

export async function deleteWithdrawal(id) {
  return apiClient.delete(`/withdrawals/${id}`);
}

export async function exportKarigarExcel(params = {}) {
  const blob = await apiClient.get('/karigar/export', {
    params: cleanQueryParams(params),
    responseType: 'blob',
  });

  const tab = params.tab || 'ledger';
  const dateStamp = formatDateDDMMYYYY(new Date()).replace(/\//g, '-');
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `karigar-${tab}-${dateStamp}.xlsx`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
