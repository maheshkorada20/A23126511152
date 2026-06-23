const { Log } = require('../../../logging-middleware/src/index.js');
const { solveKnapsack, validateTasks, validateCapacity } = require('../algorithms/knapsack');
const { fetchVehicles, validateVehicleData } = require('../services/vehicleService');
const { ValidationError } = require('../utils/errors');

async function scheduleVehicles(mechanicHours) {
  try {
    await Log('backend', 'info', 'controller', 'Schedule vehicles request initiated');
    
    validateCapacity(mechanicHours);
    
    await Log('backend', 'debug', 'controller', `Mechanic hours capacity: ${mechanicHours}`);
    
    const vehicles = await fetchVehicles();
    
    validateVehicleData(vehicles);
    
    await Log('backend', 'info', 'controller', 'Vehicle validation completed');
    
    validateTasks(vehicles);
    
    await Log('backend', 'debug', 'controller', 'Knapsack optimization started');
    
    const result = solveKnapsack(vehicles, mechanicHours);
    
    await Log('backend', 'info', 'controller', `Knapsack optimization completed: ${result.selectedTasks.length} tasks selected, total impact: ${result.totalImpact}`);
    
    const response = {
      success: true,
      data: {
        selectedTasks: result.selectedTasks,
        totalDuration: result.totalDuration,
        totalImpact: result.totalImpact,
        maxImpact: result.maxImpact,
        mechanicHours: mechanicHours,
        taskCount: result.selectedTasks.length
      }
    };
    
    await Log('backend', 'info', 'controller', 'Schedule vehicles response sent');
    
    return response;
  } catch (error) {
    await Log('backend', 'error', 'controller', `Schedule vehicles failed: ${error.message}`);
    throw error;
  }
}

module.exports = {
  scheduleVehicles
};
