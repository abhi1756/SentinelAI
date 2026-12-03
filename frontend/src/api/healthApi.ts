import axios from 'axios';
import { BackendHealthResponse, MlHealthResponse } from '../types/health';

export const checkBackendHealth = async (): Promise<BackendHealthResponse> => {
  const response = await axios.get<BackendHealthResponse>('/api/v1/health', { timeout: 3000 });
  return response.data;
};

export const checkMlHealth = async (): Promise<MlHealthResponse> => {
  const response = await axios.get<MlHealthResponse>('/ml/health', { timeout: 3000 });
  return response.data;
};
