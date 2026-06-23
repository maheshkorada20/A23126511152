require('dotenv').config();

const config = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '3000', 10),
  HOST: process.env.HOST || 'localhost',
  
  VEHICLE_API_URL: process.env.VEHICLE_API_URL || 'http://4.224.186.213/evaluation-service/vehicles',
  VEHICLE_API_TIMEOUT: parseInt(process.env.VEHICLE_API_TIMEOUT || '10000', 10),
  
  LOG_SERVICE_ENABLED: process.env.LOG_SERVICE_ENABLED !== 'false',
  
  MECHANIC_HOURS_DEFAULT: parseInt(process.env.MECHANIC_HOURS_DEFAULT || '10', 10),
  
  AUTH_TOKEN: process.env.AUTH_TOKEN || 'Bearer token-required-in-production'
};

function validateConfig() {
  if (config.PORT < 1 || config.PORT > 65535) {
    throw new Error('Invalid PORT: must be between 1 and 65535');
  }
  
  if (config.MECHANIC_HOURS_DEFAULT <= 0) {
    throw new Error('Invalid MECHANIC_HOURS_DEFAULT: must be positive');
  }
  
  return true;
}

validateConfig();

module.exports = config;
