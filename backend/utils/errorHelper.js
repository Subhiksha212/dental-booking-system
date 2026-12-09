/**
 * Extracts a safe, non-empty human-readable diagnostic string from MySQL/Node errors,
 * including Node AggregateError instances where err.message may be empty.
 */
const formatDbError = (err) => {
  if (!err) return 'Internal server error';
  if (err.message && String(err.message).trim()) return String(err.message).trim();
  if (Array.isArray(err.errors) && err.errors.length > 0) {
    const joined = err.errors
      .map((e) => (e && (e.message || e.code)) || '')
      .filter(Boolean)
      .join('; ');
    if (joined) return joined;
  }
  if (err.code && String(err.code).trim()) return String(err.code).trim();
  return 'Internal server error';
};

module.exports = { formatDbError };
