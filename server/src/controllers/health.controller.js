import env from '../config/env.js';
import { getDatabaseStatus } from '../config/db.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export function getHealth(_req, res) {
  const database = getDatabaseStatus();
  const payload = {
    status: database.connected ? 'ok' : 'degraded',
    service: 'business-hisab-api',
    environment: env.NODE_ENV,
    timezone: env.TZ,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database,
  };

  res
    .status(200)
    .json(new ApiResponse(200, payload, 'Health check completed'));
}
