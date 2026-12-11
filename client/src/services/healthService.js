import { apiClient } from './api';

export async function fetchHealthStatus() {
  return apiClient.get('/health');
}
