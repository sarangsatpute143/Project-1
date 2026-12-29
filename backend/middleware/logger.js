/**
 * HTTP Request Logger Middleware
 * Measures latency and logs incoming requests and status codes clearly.
 */
export function requestLogger(req, res, next) {
  const start = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - start;
    const statusCode = res.statusCode;
    const method = req.method;
    const url = req.originalUrl || req.url;

    // Do not flood logs during high-frequency healthchecks
    if (url === "/api/health") return;

    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${method} ${url} -> ${statusCode} (${duration}ms)`);
  });

  next();
}

