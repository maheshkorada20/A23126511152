# Logging Middleware Package

Production-grade, reusable logging middleware for AffordMed backend and frontend services.

## Overview

This package provides a centralized, stateless logging solution that:
- Validates input parameters (stack, level, package name, message)
- Sends logs to a centralized logging service
- Implements automatic retry with exponential backoff
- Handles timeouts gracefully
- Never uses `console.log()`
- Supports both backend and frontend packages

## Features

✅ Input validation (stack, level, package name, message)  
✅ HTTP POST to centralized logging service  
✅ Automatic retry with exponential backoff (3 retries)  
✅ Timeout handling (5 seconds default)  
✅ Error recovery and fallback logging  
✅ Message truncation (5000 chars max)  
✅ Unique log IDs (timestamp + random)  
✅ ISO 8601 timestamps  
✅ Zero external dependencies  
✅ Production-ready error handling  

## Installation

```bash
npm install
```

## Usage

### Basic Example

```javascript
const { Log } = require('./src/index.js');

// Log an info message from controller
await Log(
  'backend',
  'info',
  'controller',
  'Vehicle scheduling request received'
);

// Log an error from database
await Log(
  'backend',
  'error',
  'db',
  'Database connection failed: Connection timeout'
);

// Log debug message from cache
await Log(
  'backend',
  'debug',
  'cache',
  'Cache hit for key: vehicle_tasks_123'
);
```

### Supported Stacks

- `backend`
- `frontend`

### Supported Levels

- `debug` - Detailed information for debugging
- `info` - General informational messages
- `warn` - Warning messages for potential issues
- `error` - Error messages for failures
- `fatal` - Fatal errors requiring immediate attention

### Supported Backend Packages

- `cache` - Caching layer (Redis, in-memory)
- `controller` - HTTP request handlers
- `cron_job` - Scheduled tasks
- `db` - Database operations
- `domain` - Business logic
- `handler` - Event handlers and processors

### Supported Frontend Packages

- `ui` - User interface components
- `service` - API client services
- `store` - State management
- `component` - React/Vue/Angular components

## API Reference

### Log(stack, level, packageName, message)

Asynchronous function that logs a message to the centralized service.

**Parameters:**
- `stack` (string, required): Either 'backend' or 'frontend'
- `level` (string, required): One of 'debug', 'info', 'warn', 'error', 'fatal'
- `packageName` (string, required): Package origin (validated against stack)
- `message` (string, required): Log message (max 5000 chars)

**Returns:**
- Promise that resolves with server response: `{ logID: string, message: string }`
- Promise that rejects if all retries fail

**Throws:**
- Error if validation fails
- Error if all retries exhausted

**Example:**
```javascript
try {
  const response = await Log('backend', 'info', 'controller', 'Request started');
  // { logID: '1234567890-abc123', message: 'log created successfully' }
} catch (error) {
  // Handle logging failure - but don't lose the actual request
  // The error log itself would have been attempted
}
```

## Configuration

### Timeouts and Retries

Located in `src/constants.js`:

```javascript
const LOG_CONFIG = {
  TIMEOUT_MS: 5000,           // HTTP request timeout
  MAX_RETRIES: 3,             // Number of retries
  RETRY_DELAY_MS: 1000,       // Initial retry delay
  BACKOFF_MULTIPLIER: 1.5,    // Exponential backoff factor
  MAX_MESSAGE_LENGTH: 5000    // Message truncation limit
};
```

### Service Endpoint

```javascript
const LOG_ENDPOINT = 'http://4.224.186.213/evaluation-service/logs';
```

To customize, modify `src/constants.js` before importing.

## Error Handling

The logger implements multiple error handling strategies:

1. **Input Validation Errors** - Rejected immediately with clear error message
2. **Network Errors** - Retried with exponential backoff
3. **Timeout Errors** - Retried with exponential backoff
4. **HTTP 5xx Errors** - Retried with exponential backoff
5. **HTTP 4xx Errors** - Rejected immediately (no retry)
6. **Fallback Error Logging** - Attempts to log the logging failure itself

## Log Payload Format

```json
{
  "logID": "1234567890-abc123",
  "stack": "backend",
  "level": "info",
  "packageName": "controller",
  "message": "Vehicle scheduling request received",
  "timestamp": "2026-06-23T10:30:45.123Z"
}
```

## Expected Service Response

```json
{
  "logID": "4f71be67-ec23-4933-8b0b-29675392ef0f",
  "message": "log created successfully"
}
```

## Testing

Run the test suite:

```bash
npm test
```

## Architecture

```
┌─────────────────────────────────────────────────────┐
│           Application Code                          │
│  (Controllers, Services, DB, Cache, etc.)           │
└──────────────────┬──────────────────────────────────┘
                   │
                   │ await Log(...)
                   ▼
┌─────────────────────────────────────────────────────┐
│         Logging Middleware (index.js)               │
└──────────────────┬──────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────┐
│           Validation (validator.js)                 │
│  - Stack validation                                 │
│  - Level validation                                 │
│  - Package name validation                          │
│  - Message validation                               │
└──────────────────┬──────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────┐
│          Logger (logger.js)                         │
│  - Generate log ID                                  │
│  - Truncate message                                 │
│  - Build payload                                    │
│  - Send with retry logic                            │
└──────────────────┬──────────────────────────────────┘
                   │
                   ├─ Retry 1 (1000ms delay)
                   ├─ Retry 2 (1500ms delay)
                   ├─ Retry 3 (2250ms delay)
                   │
                   ▼
┌─────────────────────────────────────────────────────┐
│    Centralized Logging Service                      │
│  (4.224.186.213/evaluation-service/logs)            │
└─────────────────────────────────────────────────────┘
```

## Performance Characteristics

- **Memory**: O(1) - Stateless logger
- **Network**: 1-4 HTTP requests per log (1 + up to 3 retries)
- **Latency**: 5 seconds per request (timeout)
- **Throughput**: Async, non-blocking

## Security Considerations

1. **Message Truncation**: Prevents log injection via oversized payloads
2. **Input Validation**: Strict whitelist validation of all inputs
3. **Error Handling**: Never exposes internal error details to callers
4. **HTTP Only**: Uses standard HTTP, ensure TLS in production
5. **No Credentials**: Logger sends no authentication tokens

## Migration from console.log()

Replace all `console.log()` calls:

**Before:**
```javascript
console.log('Vehicle request received');
console.error('Database failed', error);
```

**After:**
```javascript
await Log('backend', 'info', 'controller', 'Vehicle request received');
await Log('backend', 'error', 'db', `Database failed: ${error.message}`);
```

## License

MIT

## Support

For issues or questions, contact the AffordMed Engineering team.
