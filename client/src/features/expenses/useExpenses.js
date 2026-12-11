import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createExpense,
  deleteExpense,
  fetchExpenses,
  fetchExpenseSuggestions,
  updateExpense,
} from '@/services/expenseService';

export const EXPENSE_QUERY_KEYS = {
  all: ['expenses'],
  list: (params) => ['expenses', 'list', params],
  suggestions: () => ['expenses', 'suggestions'],
};

export function useExpensesQuery(params) {
  return useQuery({
    queryKey: EXPENSE_QUERY_KEYS.list(params),
    queryFn: () => fetchExpenses(params),
    placeholderData: (prev) => prev,
  });
}

export function useExpenseSuggestionsQuery(enabled = true) {
  return useQuery({
    queryKey: EXPENSE_QUERY_KEYS.suggestions(),
    queryFn: fetchExpenseSuggestions,
    staleTime: 60 * 1000,
    enabled,
  });
}

export function useCreateExpenseMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createExpense,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: EXPENSE_QUERY_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateExpenseMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => updateExpense(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: EXPENSE_QUERY_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteExpenseMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteExpense,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: EXPENSE_QUERY_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
