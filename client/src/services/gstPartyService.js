import { apiClient } from './api';

export async function getGstParties(params = {}) {
  return apiClient.get('/gst-parties', { params });
}

export async function createGstParty(payload) {
  return apiClient.post('/gst-parties', payload);
}

export async function updateGstParty({ id, payload }) {
  return apiClient.patch(`/gst-parties/${id}`, payload);
}

export async function deleteGstParty(id) {
  return apiClient.delete(`/gst-parties/${id}`);
}
