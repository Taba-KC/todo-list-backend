// Catch-all for requests that did not match any route. Placed after all routes
// so only genuinely unknown paths reach it.
const notFound = (req, res) => {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

// Central error handler. Express forwards both thrown errors from route
// handlers and errors from earlier middleware (e.g. JSON body parsing) here.
// eslint-disable-next-line no-unused-vars -- Express identifies error handlers by their 4 args
const errorHandler = (err, req, res, next) => {
  // Malformed JSON in the request body is thrown by express.json().
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON in request body' });
  }

  // Log the full error server-side, but never leak internals to the client.
  console.error(err);

  const status = err.status || 500;
  res.status(status).json({ error: 'Something went wrong on the server' });
};

module.exports = { notFound, errorHandler };
