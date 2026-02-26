const REQUIRED_FIELDS = ['eventId', 'timestamp', 'source', 'type'];
const VALID_SOURCES = ['web', 'mobile', 'api', 'iot', 'internal'];
const VALID_TYPES = ['pageview', 'click', 'purchase', 'error', 'api_call', 'login', 'logout', 'signup'];
const VALID_REGIONS = ['us-east', 'us-west', 'eu-west', 'eu-central', 'ap-south', 'ap-east'];
const VALID_DEVICES = ['desktop', 'mobile', 'tablet'];
const VALID_STATUSES = ['success', 'error', 'timeout', 'pending'];

export function validateEvent(event) {
  const errors = [];

  if (!event || typeof event !== 'object') {
    return { valid: false, errors: ['Event must be an object'] };
  }

  for (const field of REQUIRED_FIELDS) {
    if (event[field] == null) {
      errors.push(`Missing required field: ${field}`);
    }
  }

  if (event.timestamp && (typeof event.timestamp !== 'number' || event.timestamp < 0)) {
    errors.push('timestamp must be a positive number');
  }

  if (event.source && !VALID_SOURCES.includes(event.source)) {
    errors.push(`Invalid source: ${event.source}`);
  }

  if (event.type && !VALID_TYPES.includes(event.type)) {
    errors.push(`Invalid type: ${event.type}`);
  }

  if (event.latency != null && (typeof event.latency !== 'number' || event.latency < 0)) {
    errors.push('latency must be a non-negative number');
  }

  return { valid: errors.length === 0, errors };
}

export { VALID_SOURCES, VALID_TYPES, VALID_REGIONS, VALID_DEVICES, VALID_STATUSES };
