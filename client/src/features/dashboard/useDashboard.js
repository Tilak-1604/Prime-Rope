import { useQuery } from '@tanstack/react-query';
import {
  fetchDashboardExpenseBreakdown,
  fetchDashboardRecentTransactions,
  fetchDashboardSummary,
  fetchDashboardTrends,
} from '@/services/dashboardService';

export const DASHBOARD_QUERY_KEYS = {
  all: ['dashboard'],
  summary: (params) => ['dashboard', 'summary', params],
  trends: (params) => ['dashboard', 'trends', params],
  expenseBreakdown: (params) => ['dashboard', 'expense-breakdown', params],
  recentTransactions: (params) => ['dashboard', 'recent-transactions', params],
};

export function useDashboardSummaryQuery(params) {
  return useQuery({
    queryKey: DASHBOARD_QUERY_KEYS.summary(params),
    queryFn: () => fetchDashboardSummary(params),
    placeholderData: (prev) => prev,
  });
}

export function useDashboardTrendsQuery(params) {
  return useQuery({
    queryKey: DASHBOARD_QUERY_KEYS.trends(params),
    queryFn: () => fetchDashboardTrends(params),
    placeholderData: (prev) => prev,
  });
}

export function useDashboardExpenseBreakdownQuery(params) {
  return useQuery({
    queryKey: DASHBOARD_QUERY_KEYS.expenseBreakdown(params),
    queryFn: () => fetchDashboardExpenseBreakdown(params),
    placeholderData: (prev) => prev,
  });
}

export function useDashboardRecentTransactionsQuery(params) {
  return useQuery({
    queryKey: DASHBOARD_QUERY_KEYS.recentTransactions(params),
    queryFn: () => fetchDashboardRecentTransactions(params),
    placeholderData: (prev) => prev,
  });
}
