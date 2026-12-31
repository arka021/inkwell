const mongoose = require('mongoose');

// router.param handler: a malformed MongoDB id is a 404, not a server error
module.exports = (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'Post not found' });
  next();
};
