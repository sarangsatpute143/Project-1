/**
 * NoSQL Injection Protection Middleware
 * Recursively cleans keys starting with '$' or containing '.' in-place
 * from req.body, req.query, and req.params to prevent MongoDB operator injection.
 * Compatible with Express 5 (where req.query is a getter).
 */
function sanitizeInPlace(target) {
  if (!target || typeof target !== "object") {
    return;
  }

  if (Array.isArray(target)) {
    for (const item of target) {
      if (typeof item === "object" && item !== null) {
        sanitizeInPlace(item);
      }
    }
    return;
  }

  for (const key of Object.keys(target)) {
    // Drop keys that start with '$' (MongoDB operator) or contain '.' (path traversal)
    if (key.startsWith("$") || key.includes(".")) {
      delete target[key];
    } else if (typeof target[key] === "object" && target[key] !== null) {
      sanitizeInPlace(target[key]);
    }
  }
}

export function sanitizeInput(req, _res, next) {
  if (req.body) sanitizeInPlace(req.body);
  if (req.params) sanitizeInPlace(req.params);
  if (req.query) sanitizeInPlace(req.query);
  next();
}
