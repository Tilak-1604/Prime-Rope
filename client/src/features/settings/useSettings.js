import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchSettings,
  restoreBackupFile,
  updateBusinessPreferences,
  validateBackupFile,
} from '@/services/settingsService';

export const SETTINGS_QUERY_KEYS = {
  all: ['settings'],
};

export function useSettingsQuery(enabled = true) {
  return useQuery({
    queryKey: SETTINGS_QUERY_KEYS.all,
    queryFn: fetchSettings,
    staleTime: 60 * 1000,
    enabled,
  });
}

export function useUpdatePreferencesMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateBusinessPreferences,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.all });
    },
  });
}

export function useValidateBackupMutation() {
  return useMutation({
    mutationFn: validateBackupFile,
  });
}

export function useRestoreBackupMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: restoreBackupFile,
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });
}
