import axios from 'axios';
import { SecurityAlert, SecurityPolicy, DashboardMetrics, AlertStatus } from '../types/alert';

export const fetchDashboardMetrics = async (): Promise<DashboardMetrics> => {
  const resp = await axios.get<DashboardMetrics>('/api/v1/dashboard/metrics', { timeout: 4000 });
  return resp.data;
};

export const fetchAlerts = async (severity?: string, status?: string): Promise<SecurityAlert[]> => {
  const params: Record<string, string> = {};
  if (severity) params.severity = severity;
  if (status) params.status = status;
  const resp = await axios.get<SecurityAlert[]>('/api/v1/alerts', { params, timeout: 4000 });
  return resp.data;
};

export const updateAlertStatus = async (id: string, status: AlertStatus): Promise<SecurityAlert> => {
  const resp = await axios.patch<SecurityAlert>(`/api/v1/alerts/${id}/status`, { status });
  return resp.data;
};

export const fetchPolicies = async (): Promise<SecurityPolicy[]> => {
  const resp = await axios.get<SecurityPolicy[]>('/api/v1/policies', { timeout: 4000 });
  return resp.data;
};

export const updatePolicy = async (id: string, updates: Partial<SecurityPolicy>): Promise<SecurityPolicy> => {
  const resp = await axios.put<SecurityPolicy>(`/api/v1/policies/${id}`, updates);
  return resp.data;
};

export const simulateTraffic = async (scenario: string): Promise<any> => {
  const resp = await axios.post(`/api/v1/demo/simulate-traffic`, null, {
    params: { scenario },
    timeout: 6000,
  });
  return resp.data;
};
