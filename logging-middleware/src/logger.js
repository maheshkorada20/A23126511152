const http = require('http');
const { LOG_ENDPOINT, LOG_CONFIG } = require('./constants');
const { validateLogInput } = require('./validator');

function generateLogID() {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 15);
  return `${timestamp}-${random}`;
}

function truncateMessage(message, maxLength = LOG_CONFIG.MAX_MESSAGE_LENGTH) {
  const messageStr = String(message);
  if (messageStr.length > maxLength) {
    return messageStr.substring(0, maxLength) + '...';
  }
  return messageStr;
}

async function sendLogToService(logPayload, retryCount = 0) {
  return new Promise((resolve, reject) => {
    const url = new URL(LOG_ENDPOINT);
    
    const postData = JSON.stringify(logPayload);
    
    const options = {
      hostname: url.hostname,
      port: url.port || 80,
      path: url.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      },
      timeout: LOG_CONFIG.TIMEOUT_MS
    };
    
    const req = http.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            const parsedResponse = JSON.parse(data);
            resolve(parsedResponse);
          } catch (e) {
            resolve({ success: true, statusCode: res.statusCode });
          }
        } else {
          const error = new Error(`HTTP ${res.statusCode}: ${data}`);
          error.statusCode = res.statusCode;
          error.retryable = res.statusCode >= 500;
          reject(error);
        }
      });
    });
    
    req.on('error', (error) => {
      error.retryable = true;
      reject(error);
    });
    
    req.on('timeout', () => {
      req.destroy();
      const error = new Error('Log service request timeout');
      error.retryable = true;
      reject(error);
    });
    
    req.write(postData);
    req.end();
  });
}

async function retryWithBackoff(logPayload, retryCount = 0) {
  try {
    const response = await sendLogToService(logPayload, retryCount);
    return response;
  } catch (error) {
    if (retryCount < LOG_CONFIG.MAX_RETRIES && error.retryable) {
      const delay = LOG_CONFIG.RETRY_DELAY_MS * Math.pow(LOG_CONFIG.BACKOFF_MULTIPLIER, retryCount);
      await new Promise((resolve) => setTimeout(resolve, delay));
      return retryWithBackoff(logPayload, retryCount + 1);
    }
    throw error;
  }
}

async function Log(stack, level, packageName, message) {
  try {
    validateLogInput(stack, level, packageName, message);
    
    const truncatedMessage = truncateMessage(message);
    
    const logPayload = {
      logID: generateLogID(),
      stack,
      level,
      packageName,
      message: truncatedMessage,
      timestamp: new Date().toISOString()
    };
    
    const response = await retryWithBackoff(logPayload);
    return response;
  } catch (error) {
    const errorPayload = {
      logID: generateLogID(),
      stack: 'backend',
      level: 'error',
      packageName: 'logger',
      message: `Logging failed: ${error.message}`,
      timestamp: new Date().toISOString(),
      originalError: error.message
    };
    
    try {
      await sendLogToService(errorPayload);
    } catch (fallbackError) {
      // Silent failure - cannot send error logs
    }
    
    // Do not throw - gracefully handle logging failures to prevent API errors
    return { success: false, error: error.message, logged: false };
  }
}

module.exports = {
  Log,
  generateLogID,
  truncateMessage
};
