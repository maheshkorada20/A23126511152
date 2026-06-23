const { Log } = require('../../../logging-middleware/src/index.js');
const { authMiddleware } = require('../middleware/auth');
const { handleScheduleVehiclesRequest, handleHealthCheck, handleNotFound } = require('../middleware/handlers');

async function router(req, res) {
  const url = req.url;
  const method = req.method;
  
  if (url === '/health' && method === 'GET') {
    return handleHealthCheck(req, res);
  }
  
  if ((url === '/vehicles' || url === '/schedule') && (method === 'GET' || method === 'POST' || method === 'PUT')) {
    await authMiddleware(req, res, () => {});
    
    if (!res.headersSent) {
      return handleScheduleVehiclesRequest(req, res);
    }
    return;
  }
  
  return handleNotFound(req, res);
}

module.exports = {
  router
};
