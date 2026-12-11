import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createWithdrawal,
  deleteWithdrawal,
  fetchKarigarIncome,
  fetchKarigarLedger,
  fetchKarigarSummary,
  fetchWithdrawals,
  updateWithdrawal,
} from '@/services/karigarService';

export const KARIGAR_QUERY_KEYS = {
  all: ['karigar'],
  summary: (params) => ['karigar', 'summary', params],
  income: (params) => ['karigar', 'income', params],
  ledger: (params) => ['karigar', 'ledger', params],
  withdrawals: (params) => ['withdrawals', 'list', params],
};

function invalidateKarigarDependents(queryClient) {
  queryClient.invalidateQueries({ queryKey: KARIGAR_QUERY_KEYS.all });
  queryClient.invalidateQueries({ queryKey: ['withdrawals'] });
  queryClient.invalidateQueries({ queryKey: ['dashboard'] });
}

export function useKarigarSummaryQuery(params, enabled = true) {
  return useQuery({
    queryKey: KARIGAR_QUERY_KEYS.summary(params),
    queryFn: () => fetchKarigarSummary(params),
    placeholderData: (prev) => prev,
    enabled,
  });
}

export function useKarigarIncomeQuery(params, enabled = true) {
  return useQuery({
    queryKey: KARIGAR_QUERY_KEYS.income(params),
    queryFn: () => fetchKarigarIncome(params),
    placeholderData: (prev) => prev,
    enabled,
  });
}

export function useKarigarLedgerQuery(params, enabled = true) {
  return useQuery({
    queryKey: KARIGAR_QUERY_KEYS.ledger(params),
    queryFn: () => fetchKarigarLedger(params),
    placeholderData: (prev) => prev,
    enabled,
  });
}

export function useWithdrawalsQuery(params, enabled = true) {
  return useQuery({
    queryKey: KARIGAR_QUERY_KEYS.withdrawals(params),
    queryFn: () => fetchWithdrawals(params),
    placeholderData: (prev) => prev,
    enabled,
  });
}

export function useCreateWithdrawalMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createWithdrawal,
    onSuccess: () => invalidateKarigarDependents(queryClient),
  });
}

export function useUpdateWithdrawalMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => updateWithdrawal(id, payload),
    onSuccess: () => invalidateKarigarDependents(queryClient),
  });
}

export function useDeleteWithdrawalMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteWithdrawal,
    onSuccess: () => invalidateKarigarDependents(queryClient),
  });
}
