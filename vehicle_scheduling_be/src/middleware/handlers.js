const { Log } = require('../../../logging-middleware/src/index.js');
const { scheduleVehicles } = require('../controllers/vehicleController');
const { sendJsonResponse, sendErrorResponse, parseRequestBody } = require('../utils/http');
const { handleError } = require('../utils/errors');
const config = require('../config');

async function handleScheduleVehiclesRequest(req, res) {
  try {
    await Log('backend', 'info', 'handler', 'Schedule vehicles request received');
    
    let mechanicHours = config.MECHANIC_HOURS_DEFAULT;
    
    if (req.method === 'POST' || req.method === 'PUT') {
      try {
        const body = await parseRequestBody(req);
        if (body.mechanicHours !== undefined) {
          mechanicHours = body.mechanicHours;
        }
      } catch (parseError) {
        await Log('backend', 'warn', 'handler', `Request body parse error: ${parseError.message}`);
        mechanicHours = config.MECHANIC_HOURS_DEFAULT;
      }
    }
    
    if (typeof mechanicHours !== 'number' || mechanicHours <= 0) {
      mechanicHours = config.MECHANIC_HOURS_DEFAULT;
    }
    
    await Log('backend', 'debug', 'handler', `Using mechanic hours: ${mechanicHours}`);
    
    const result = await scheduleVehicles(mechanicHours);
    
    await Log('backend', 'info', 'handler', 'Schedule vehicles handler completed successfully');
    
    await sendJsonResponse(res, 200, result);
  } catch (error) {
    await handleError(error, res);
  }
}

async function handleHealthCheck(req, res) {
  try {
    await Log('backend', 'debug', 'handler', 'Health check request');
    
    const healthStatus = {
      success: true,
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'vehicle-scheduling-backend',
      uptime: process.uptime()
    };
    
    await sendJsonResponse(res, 200, healthStatus);
  } catch (error) {
    await handleError(error, res);
  }
}

async function handleNotFound(req, res) {
  try {
    await Log('backend', 'warn', 'handler', `Not found: ${req.method} ${req.url}`);
    
    await sendErrorResponse(res, 404, `Route not found: ${req.url}`, 'NOT_FOUND');
  } catch (error) {
    await handleError(error, res);
  }
}

module.exports = {
  handleScheduleVehiclesRequest,
  handleHealthCheck,
  handleNotFound
};
