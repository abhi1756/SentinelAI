export interface BackendHealthResponse {
  status: string;
  service: string;
  version: string;
  timestamp: string;
  startedAt: string;
  configuredMlServiceUrl: string;
  database: string;
}

export interface MlHealthResponse {
  status: string;
  service: string;
  version: string;
  uptime_seconds: number;
  models_loaded: {
    isolation_forest: boolean;
    random_forest: boolean;
    rule_engine: boolean;
  };
}
