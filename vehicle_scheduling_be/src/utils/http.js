const http = require('http');
const https = require('https');
const { Log } = require('../../../logging-middleware/src/index.js');

async function makeHttpRequest(url, options = {}) {
  const timeout = options.timeout || 10000;
  const retries = options.retries || 3;
  const retryDelay = options.retryDelay || 1000;
  
  const makeRequest = () => {
    return new Promise((resolve, reject) => {
      const isHttps = url.startsWith('https');
      const client = isHttps ? https : http;
      
      const req = client.get(url, { timeout }, (res) => {
        let data = '';
        
        res.on('data', (chunk) => {
          data += chunk;
        });
        
        res.on('end', () => {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            try {
              const parsed = JSON.parse(data);
              resolve(parsed);
            } catch (e) {
              reject(new Error(`Failed to parse response: ${e.message}`));
            }
          } else {
            const error = new Error(
              `HTTP ${res.statusCode}: ${data.substring(0, 100)}`
            );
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
        const error = new Error('Request timeout');
        error.retryable = true;
        reject(error);
      });
    });
  };
  
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const result = await makeRequest();
      return result;
    } catch (error) {
      if (attempt === retries || !error.retryable) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, retryDelay * attempt));
    }
  }
}

async function parseRequestBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 1e6) {
        reject(new Error('Payload too large'));
      }
    });
    
    req.on('end', () => {
      try {
        const parsed = JSON.parse(data);
        resolve(parsed);
      } catch (e) {
        reject(new Error(`Invalid JSON: ${e.message}`));
      }
    });
    
    req.on('error', reject);
  });
}

async function sendJsonResponse(res, statusCode, data) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

async function sendErrorResponse(res, statusCode, message, errorCode = 'ERROR') {
  const errorResponse = {
    success: false,
    error: {
      code: errorCode,
      message
    }
  };
  
  await sendJsonResponse(res, statusCode, errorResponse);
}

module.exports = {
  makeHttpRequest,
  parseRequestBody,
  sendJsonResponse,
  sendErrorResponse
};
