export type Severity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type AlertStatus = 'NEW' | 'INVESTIGATING' | 'RESOLVED' | 'FALSE_POSITIVE';

export interface SecurityAlert {
  id: string;
  clientHash: string;
  alertType: string;
  ruleScore: number;
  isolationForestScore: number;
  randomForestProb: number;
  compositeRiskScore: number;
  severity: Severity;
  recommendedAction: string;
  explanation: string;
  status: AlertStatus;
  triggeredAt: string;
}

export interface SecurityPolicy {
  id: string;
  policyName: string;
  mediumThreshold: number;
  highThreshold: number;
  criticalThreshold: number;
  enforceMode: boolean;
  updatedAt: string;
}

export interface ApiEvent {
  id: string;
  clientHash: string;
  method: string;
  uriTemplate: string;
  responseStatus: number;
  responseTimeMs: number;
  timestamp: string;
}

export interface DashboardMetrics {
  totalRequests: number;
  totalAlerts: number;
  criticalAlerts: number;
  highAlerts: number;
  mediumAlerts: number;
  averageLatencyMs: number;
  recentEvents: ApiEvent[];
  recentAlerts: SecurityAlert[];
  severityBreakdown: {
    CRITICAL: number;
    HIGH: number;
    MEDIUM: number;
    LOW: number;
  };
}
