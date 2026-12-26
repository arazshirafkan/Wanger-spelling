const SECRET_KEY = /(?:authorization|token|secret|api.?key|password|email|prompt|answer|transcript|content|words)/i;

function sanitize(value, depth = 0) {
  if (depth > 3) return '[truncated]';
  if (value === null || value === undefined || typeof value === 'boolean' || typeof value === 'number') return value;
  if (typeof value === 'string') return value.slice(0, 120);
  if (Array.isArray(value)) return value.slice(0, 8).map(item => sanitize(item, depth + 1));
  if (typeof value === 'object') {
    const out = {};
    for (const [key, item] of Object.entries(value).slice(0, 20)) {
      out[key] = SECRET_KEY.test(key) ? '[redacted]' : sanitize(item, depth + 1);
    }
    return out;
  }
  return String(value);
}

export function createLogger({ maxEntries = 100, sink = console, now = Date.now } = {}) {
  const entries = [];
  const write = (level, event, context = {}) => {
    const entry = { at: now(), level, event: String(event || 'unknown').slice(0, 80), context: sanitize(context) };
    entries.push(entry);
    if (entries.length > maxEntries) entries.splice(0, entries.length - maxEntries);
    const method = typeof sink?.[level] === 'function' ? sink[level] : sink?.log;
    method?.call(sink, '[Wanger]', entry);
    return entry;
  };
  return {
    info: (event, context) => write('info', event, context),
    warn: (event, context) => write('warn', event, context),
    error: (event, error, context = {}) => write('error', event, {
      ...context,
      errorName: error?.name || 'Error',
      errorCode: error?.code || 'unknown'
    }),
    entries: () => entries.slice()
  };
}
