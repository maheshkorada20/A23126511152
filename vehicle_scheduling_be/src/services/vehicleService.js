const { Log } = require('../../../logging-middleware/src/index.js');
const { makeHttpRequest } = require('../utils/http');
const config = require('../config');
const { ValidationError, ExternalServiceError } = require('../utils/errors');

async function fetchVehicles() {
  try {
    await Log('backend', 'info', 'service', 'Vehicle API call started');
    
    const vehicles = await makeHttpRequest(config.VEHICLE_API_URL, {
      timeout: config.VEHICLE_API_TIMEOUT,
      retries: 3,
      retryDelay: 1000
    });
    
    await Log('backend', 'info', 'service', `Vehicle API returned ${Array.isArray(vehicles) ? vehicles.length : 1} vehicle(s)`);
    
    return vehicles;
  } catch (error) {
    await Log('backend', 'error', 'service', `Vehicle API failed: ${error.message}`);
    throw new ExternalServiceError(
      `Failed to fetch vehicles: ${error.message}`,
      error.statusCode || 502,
      { originalError: error.message }
    );
  }
}

function validateVehicleData(vehicles) {
  if (!Array.isArray(vehicles)) {
    throw new ValidationError('Vehicle API must return an array');
  }
  
  if (vehicles.length === 0) {
    throw new ValidationError('No vehicles available');
  }
  
  vehicles.forEach((vehicle, index) => {
    if (!vehicle.TaskID || typeof vehicle.TaskID !== 'string') {
      throw new ValidationError(`Vehicle ${index}: TaskID is required and must be string`);
    }
    
    if (typeof vehicle.Duration !== 'number' || vehicle.Duration <= 0) {
      throw new ValidationError(`Vehicle ${index}: Duration must be positive number`);
    }
    
    if (typeof vehicle.Impact !== 'number' || vehicle.Impact <= 0) {
      throw new ValidationError(`Vehicle ${index}: Impact must be positive number`);
    }
  });
  
  return true;
}

module.exports = {
  fetchVehicles,
  validateVehicleData
};
