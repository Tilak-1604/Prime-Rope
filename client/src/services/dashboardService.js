import { apiClient } from './api';

function cleanQueryParams(params = {}) {
  const cleaned = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

export async function fetchDashboardSummary(params = {}) {
  return apiClient.get('/dashboard/summary', {
    params: cleanQueryParams(params),
  });
}

export async function fetchDashboardTrends(params = {}) {
  return apiClient.get('/dashboard/trends', {
    params: cleanQueryParams(params),
  });
}

export async function fetchDashboardExpenseBreakdown(params = {}) {
  return apiClient.get('/dashboard/expense-breakdown', {
    params: cleanQueryParams(params),
  });
}

export async function fetchDashboardRecentTransactions(params = {}) {
  return apiClient.get('/dashboard/recent-transactions', {
    params: cleanQueryParams(params),
  });
}
