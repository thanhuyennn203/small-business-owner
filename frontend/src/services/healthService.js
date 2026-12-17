import { API_ENDPOINTS } from '../constants/apiEndpoints';
import apiClient from './apiClient';

export async function checkHealth() {
  return apiClient.get(API_ENDPOINTS.HEALTH);
}
