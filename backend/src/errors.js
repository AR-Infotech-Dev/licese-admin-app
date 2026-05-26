function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function sendError(err, _req, res, _next) {
  const status = err.statusCode || 500;
  const body = {
    error: err.message || "Internal server error",
  };

  if (err.code) body.code = err.code;
  if (err.requestId) body.requestId = err.requestId;
  if (err.license) body.license = err.license;

  res.status(status).json(body);
}

module.exports = {
  asyncHandler,
  sendError,
};
