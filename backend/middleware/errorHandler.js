export function notFoundHandler(req, res) {
  const route = `${req.method} ${req.path}`;

  return res.status(404).json({
    message: `Route not found: ${route}`,
  });
}

export function errorHandler(error, _req, res, _next) {
  console.error(error?.stack || error);

  if (error?.name === "ValidationError") {
    return res.status(400).json({
      message: "Some submitted fields are invalid.",
    });
  }

  if (error?.name === "CastError") {
    return res.status(400).json({
      message: "Invalid resource identifier.",
    });
  }

  if (error?.code === 11000) {
    return res.status(409).json({
      message: "That email address is already registered.",
    });
  }

  const statusCode = Number(error?.status) || 500;
  let message = error?.message || "A server error occurred.";

  // In production, hide the detailed error message.
  if (process.env.NODE_ENV === "production") {
    message = "A server error occurred.";
  }

  return res.status(statusCode).json({ message });
}