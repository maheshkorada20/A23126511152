const { Log } = require('../../../logging-middleware/src/index.js');

function solveKnapsack(tasks, capacity) {
  const n = tasks.length;
  
  const dp = Array(capacity + 1).fill(0);
  
  for (let i = 0; i < n; i++) {
    const duration = tasks[i].Duration;
    const impact = tasks[i].Impact;
    
    for (let w = capacity; w >= duration; w--) {
      dp[w] = Math.max(dp[w], dp[w - duration] + impact);
    }
  }
  
  const maxImpact = dp[capacity];
  
  const selected = [];
  let remainingCapacity = capacity;
  
  for (let i = n - 1; i >= 0; i--) {
    const duration = tasks[i].Duration;
    const impact = tasks[i].Impact;
    
    if (
      remainingCapacity >= duration &&
      dp[remainingCapacity] === dp[remainingCapacity - duration] + impact
    ) {
      selected.push(tasks[i]);
      remainingCapacity -= duration;
      dp[remainingCapacity] -= impact;
    }
  }
  
  selected.reverse();
  
  const totalDuration = selected.reduce((sum, task) => sum + task.Duration, 0);
  const totalImpact = selected.reduce((sum, task) => sum + task.Impact, 0);
  
  return {
    selectedTasks: selected,
    totalDuration,
    totalImpact,
    maxImpact
  };
}

function validateTasks(tasks) {
  if (!Array.isArray(tasks)) {
    throw new Error('Tasks must be an array');
  }
  
  if (tasks.length === 0) {
    throw new Error('Tasks array cannot be empty');
  }
  
  tasks.forEach((task, index) => {
    if (!task.TaskID || typeof task.TaskID !== 'string') {
      throw new Error(`Task ${index}: TaskID must be a non-empty string`);
    }
    
    if (typeof task.Duration !== 'number' || task.Duration <= 0) {
      throw new Error(`Task ${index}: Duration must be a positive number`);
    }
    
    if (typeof task.Impact !== 'number' || task.Impact <= 0) {
      throw new Error(`Task ${index}: Impact must be a positive number`);
    }
  });
  
  return true;
}

function validateCapacity(capacity) {
  if (typeof capacity !== 'number' || capacity <= 0) {
    throw new Error('Capacity (mechanicHours) must be a positive number');
  }
  
  return true;
}

module.exports = {
  solveKnapsack,
  validateTasks,
  validateCapacity
};
