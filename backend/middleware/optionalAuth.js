const jwt = require('jsonwebtoken');
const User = require('../models/userModel');

// Attaches req.user when a valid Bearer token is provided; allows guest chat otherwise.
const optionalAuth = async (req, res, next) => {
  const { authorization } = req.headers;

  if (!authorization || !authorization.startsWith('Bearer ')) {
    req.user = null;
    return next();
  }

  const token = authorization.split(' ')[1];

  try {
    const { _id } = jwt.verify(token, process.env.SECRET);
    req.user = await User.findOne({ _id }).select('_id email');
  } catch (error) {
    req.user = null;
  }

  return next();
};

module.exports = optionalAuth;
