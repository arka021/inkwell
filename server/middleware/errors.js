const notFound = (req, res) => res.status(404).json({ message: 'Route not found' });

function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  // Upload problems (file too large, wrong field) are the client's fault
  if (err.name === 'MulterError') {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'Image must be 5 MB or smaller' : err.message;
    return res.status(400).json({ message });
  }
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors || {})[0]?.message || 'Invalid data';
    return res.status(400).json({ message });
  }

  const status = err.status || 500;
  if (status >= 500) {
    // Log the details, but never send internals to the browser
    console.error(err);
    return res.status(status).json({ message: 'Something went wrong, please try again' });
  }
  res.status(status).json({ message: err.message });
}

module.exports = { notFound, errorHandler };
