const { Log } = require('../../../logging-middleware/src/index.js');
const { UnauthorizedError } = require('../utils/errors');

async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      await Log('backend', 'warn', 'middleware', 'Missing authorization header');
      throw new UnauthorizedError('Missing authorization header');
    }
    
    const [scheme, token] = authHeader.split(' ');
    
    if (scheme !== 'Bearer') {
      await Log('backend', 'warn', 'middleware', 'Invalid authorization scheme');
      throw new UnauthorizedError('Invalid authorization scheme');
    }
    
    if (!token || token.length < 10) {
      await Log('backend', 'warn', 'middleware', 'Invalid or missing token');
      throw new UnauthorizedError('Invalid or missing token');
    }
    
    req.authToken = token;
    await Log('backend', 'debug', 'middleware', 'Authorization successful');
    next();
  } catch (error) {
    const statusCode = error.statusCode || 500;
    const code = error.code || 'INTERNAL_ERROR';
    
    res.writeHead(statusCode, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      success: false,
      error: { code, message: error.message }
    }));
  }
}

async function errorHandlingMiddleware(error, req, res, next) {
  await Log('backend', 'error', 'middleware', `Error middleware: ${error.message}`);
  
  const statusCode = error.statusCode || 500;
  const code = error.code || 'INTERNAL_ERROR';
  
  res.writeHead(statusCode, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({
    success: false,
    error: { code, message: error.message }
  }));
}

module.exports = {
  authMiddleware,
  errorHandlingMiddleware
};
