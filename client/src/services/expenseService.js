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

export async function fetchExpenses(params = {}) {
  return apiClient.get('/expenses', { params: cleanQueryParams(params) });
}

export async function fetchExpenseSummary(params = {}) {
  return apiClient.get('/expenses/summary', {
    params: cleanQueryParams(params),
  });
}

export async function fetchExpenseSuggestions() {
  return apiClient.get('/expenses/suggestions');
}

export async function createExpense(payload) {
  return apiClient.post('/expenses', payload);
}

export async function updateExpense(id, payload) {
  return apiClient.patch(`/expenses/${id}`, payload);
}

export async function deleteExpense(id) {
  return apiClient.delete(`/expenses/${id}`);
}

export async function exportExpensesExcel(params = {}) {
  const blob = await apiClient.get('/expenses/export', {
    params: cleanQueryParams(params),
    responseType: 'blob',
  });

  const dateStamp = formatDateDDMMYYYY(new Date()).replace(/\//g, '-');
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `expenses-${dateStamp}.xlsx`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
