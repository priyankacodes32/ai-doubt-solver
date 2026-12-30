// Central error handler: must be registered after all routes.
// Known client errors get a 4xx with a useful message; anything else is logged
// and returned as a generic 500 so internal details are not leaked.
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors || {}).map(e => e.message).join(', ') || 'Invalid data';
    return res.status(400).json({ success: false, message });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: `Invalid ${err.path}` });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'Value';
    return res.status(400).json({ success: false, message: `${field} already exists` });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Invalid JSON in request body' });
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'Request body is too large' });
  }

  console.error(err.stack || err);
  res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
};

module.exports = errorHandler;
