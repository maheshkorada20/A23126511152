const { Log, generateLogID, truncateMessage } = require('./logger');
const { 
  validateStack, 
  validateLevel, 
  validatePackageName, 
  validateMessage, 
  validateLogInput 
} = require('./validator');
const { 
  VALID_STACKS, 
  VALID_LEVELS, 
  VALID_BACKEND_PACKAGES, 
  VALID_FRONTEND_PACKAGES, 
  LOG_ENDPOINT, 
  LOG_CONFIG 
} = require('./constants');

module.exports = {
  Log,
  generateLogID,
  truncateMessage,
  validateStack,
  validateLevel,
  validatePackageName,
  validateMessage,
  validateLogInput,
  VALID_STACKS,
  VALID_LEVELS,
  VALID_BACKEND_PACKAGES,
  VALID_FRONTEND_PACKAGES,
  LOG_ENDPOINT,
  LOG_CONFIG
};
