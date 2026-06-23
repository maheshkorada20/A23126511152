const http = require('http');
const { Log } = require('../../logging-middleware/src/index.js');
const config = require('./config');
const { router } = require('./routes');

const server = http.createServer(async (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('X-Service', 'vehicle-scheduling-backend');
  
  try {
    await router(req, res);
  } catch (error) {
    await Log('backend', 'fatal', 'handler', `Unhandled error: ${error.message}`);
    
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Internal server error' }
      }));
    }
  }
});

const PORT = config.PORT;
const HOST = config.HOST;

server.listen(PORT, HOST, async () => {
  try {
    await Log(
      'backend',
      'info',
      'controller',
      `Vehicle Scheduling Backend started on ${HOST}:${PORT}`
    );
  } catch (logError) {
    // Silently fail if logging fails on startup
  }
});

server.on('error', async (error) => {
  try {
    await Log('backend', 'fatal', 'handler', `Server error: ${error.message}`);
  } catch (logError) {
    // Silent failure
  }
  process.exit(1);
});

process.on('SIGTERM', async () => {
  try {
    await Log('backend', 'info', 'controller', 'SIGTERM received, shutting down gracefully');
  } catch (logError) {
    // Silent failure
  }
  
  server.close(() => {
    try {
      Log('backend', 'info', 'controller', 'Server closed');
    } catch (logError) {
      // Silent failure
    }
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  try {
    await Log('backend', 'info', 'controller', 'SIGINT received, shutting down gracefully');
  } catch (logError) {
    // Silent failure
  }
  
  server.close(() => {
    try {
      Log('backend', 'info', 'controller', 'Server closed');
    } catch (logError) {
      // Silent failure
    }
    process.exit(0);
  });
});

module.exports = server;
