const {
  VALID_STACKS,
  VALID_LEVELS,
  VALID_BACKEND_PACKAGES,
  VALID_FRONTEND_PACKAGES
} = require('./constants');

function validateStack(stack) {
  if (!stack || typeof stack !== 'string') {
    throw new Error('Stack must be a non-empty string');
  }
  
  const validStacks = Object.values(VALID_STACKS);
  if (!validStacks.includes(stack)) {
    throw new Error(`Invalid stack: ${stack}. Valid values: ${validStacks.join(', ')}`);
  }
  
  return true;
}

function validateLevel(level) {
  if (!level || typeof level !== 'string') {
    throw new Error('Level must be a non-empty string');
  }
  
  const validLevels = Object.values(VALID_LEVELS);
  if (!validLevels.includes(level)) {
    throw new Error(`Invalid level: ${level}. Valid values: ${validLevels.join(', ')}`);
  }
  
  return true;
}

function validatePackageName(stack, packageName) {
  if (!packageName || typeof packageName !== 'string') {
    throw new Error('Package name must be a non-empty string');
  }
  
  const validPackages = stack === VALID_STACKS.BACKEND
    ? Object.values(VALID_BACKEND_PACKAGES)
    : Object.values(VALID_FRONTEND_PACKAGES);
  
  if (!validPackages.includes(packageName)) {
    throw new Error(
      `Invalid package name: ${packageName}. Valid values for ${stack}: ${validPackages.join(', ')}`
    );
  }
  
  return true;
}

function validateMessage(message) {
  if (message === undefined || message === null) {
    throw new Error('Message cannot be null or undefined');
  }
  
  const messageStr = String(message);
  if (messageStr.length === 0) {
    throw new Error('Message cannot be empty');
  }
  
  return true;
}

function validateLogInput(stack, level, packageName, message) {
  validateStack(stack);
  validateLevel(level);
  validatePackageName(stack, packageName);
  validateMessage(message);
  
  return true;
}

module.exports = {
  validateStack,
  validateLevel,
  validatePackageName,
  validateMessage,
  validateLogInput
};
