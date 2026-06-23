const VALID_STACKS = {
  BACKEND: 'backend',
  FRONTEND: 'frontend'
};

const VALID_LEVELS = {
  DEBUG: 'debug',
  INFO: 'info',
  WARN: 'warn',
  ERROR: 'error',
  FATAL: 'fatal'
};

const VALID_BACKEND_PACKAGES = {
  CACHE: 'cache',
  CONTROLLER: 'controller',
  CRON_JOB: 'cron_job',
  DB: 'db',
  DOMAIN: 'domain',
  HANDLER: 'handler'
};

const VALID_FRONTEND_PACKAGES = {
  UI: 'ui',
  SERVICE: 'service',
  STORE: 'store',
  COMPONENT: 'component'
};

const LOG_ENDPOINT = 'http://4.224.186.213/evaluation-service/logs';

const LOG_CONFIG = {
  TIMEOUT_MS: 5000,
  MAX_RETRIES: 3,
  RETRY_DELAY_MS: 1000,
  BACKOFF_MULTIPLIER: 1.5,
  MAX_MESSAGE_LENGTH: 5000
};

module.exports = {
  VALID_STACKS,
  VALID_LEVELS,
  VALID_BACKEND_PACKAGES,
  VALID_FRONTEND_PACKAGES,
  LOG_ENDPOINT,
  LOG_CONFIG
};
