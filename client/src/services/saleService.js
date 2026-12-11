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

export async function fetchSales(params = {}) {
  return apiClient.get('/sales', { params: cleanQueryParams(params) });
}

export async function fetchSaleSummary(params = {}) {
  return apiClient.get('/sales/summary', { params: cleanQueryParams(params) });
}

export async function fetchSaleSuggestions() {
  return apiClient.get('/sales/suggestions');
}

export async function createSale(payload) {
  return apiClient.post('/sales', payload);
}

export async function updateSale(id, payload) {
  return apiClient.patch(`/sales/${id}`, payload);
}

export async function deleteSale(id) {
  return apiClient.delete(`/sales/${id}`);
}

export async function exportSalesExcel(params = {}) {
  const blob = await apiClient.get('/sales/export', {
    params: cleanQueryParams(params),
    responseType: 'blob',
  });

  const dateStamp = formatDateDDMMYYYY(new Date()).replace(/\//g, '-');
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `sales-${dateStamp}.xlsx`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
