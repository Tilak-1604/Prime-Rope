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

export async function fetchPurchases(params = {}) {
  return apiClient.get('/purchases', { params: cleanQueryParams(params) });
}

export async function fetchPurchaseSummary(params = {}) {
  return apiClient.get('/purchases/summary', {
    params: cleanQueryParams(params),
  });
}

export async function fetchPurchaseSuggestions() {
  return apiClient.get('/purchases/suggestions');
}

export async function createPurchase(payload) {
  return apiClient.post('/purchases', payload);
}

export async function updatePurchase(id, payload) {
  return apiClient.patch(`/purchases/${id}`, payload);
}

export async function deletePurchase(id) {
  return apiClient.delete(`/purchases/${id}`);
}

export async function exportPurchasesExcel(params = {}) {
  const blob = await apiClient.get('/purchases/export', {
    params: cleanQueryParams(params),
    responseType: 'blob',
  });

  const dateStamp = formatDateDDMMYYYY(new Date()).replace(/\//g, '-');
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `purchases-${dateStamp}.xlsx`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
