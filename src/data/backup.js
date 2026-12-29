const MAX_BACKUP_BYTES = 50 * 1024 * 1024;
const MAX_RECORDS = 200_000;
const DANGEROUS_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const hasOwn = (value, key) => Object.prototype.hasOwnProperty.call(value, key);

function validateRecordMap(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError('Backup records must be a JSON object');
  }
  const keys = Object.keys(value);
  if (keys.length > MAX_RECORDS) throw new RangeError('Backup contains too many records');
  for (const key of keys) {
    if (!key || key.length > 256 || DANGEROUS_KEYS.has(key)) {
      throw new TypeError('Backup contains an invalid record key');
    }
    const record = value[key];
    if (!record || typeof record !== 'object' || Array.isArray(record) ||
        !hasOwn(record, 'v') || !hasOwn(record, 'u') ||
        typeof record.u !== 'number' || !Number.isFinite(record.u) || record.u < 0) {
      throw new TypeError('Backup record is malformed: ' + key);
    }
  }
  return value;
}

export function createBackup(records, exportedAt = Date.now()) {
  validateRecordMap(records);
  if (!Number.isFinite(exportedAt) || exportedAt < 0) throw new TypeError('Invalid backup timestamp');
  return JSON.stringify({
    format: 'wanger-spelling-backup',
    schemaVersion: 1,
    exportedAt,
    records
  });
}

export function parseBackup(input) {
  if (typeof input !== 'string') throw new TypeError('Backup file must be text');
  if (new TextEncoder().encode(input).byteLength > MAX_BACKUP_BYTES) {
    throw new RangeError('Backup file exceeds the 50 MiB safety limit');
  }
  let parsed;
  try { parsed = JSON.parse(input); }
  catch { throw new TypeError('Backup file is not valid JSON'); }

  if (parsed && parsed.format === 'wanger-spelling-backup') {
    if (parsed.schemaVersion !== 1) throw new TypeError('Unsupported backup schema version');
    if (!Number.isFinite(parsed.exportedAt) || parsed.exportedAt < 0) {
      throw new TypeError('Backup export timestamp is invalid');
    }
    return validateRecordMap(parsed.records);
  }

  // Backward compatibility: version-1 backups were exported as the raw D record map.
  return validateRecordMap(parsed);
}

export function mergeBackup(currentRecords, incomingRecords) {
  validateRecordMap(incomingRecords);
  const next = { ...(currentRecords || {}) };
  const updatedKeys = [];
  for (const key of Object.keys(incomingRecords)) {
    const incoming = incomingRecords[key];
    const current = next[key];
    if (!current || typeof current.u !== 'number' || incoming.u > current.u) {
      next[key] = incoming;
      updatedKeys.push(key);
    }
  }
  return { records: next, updatedKeys };
}
