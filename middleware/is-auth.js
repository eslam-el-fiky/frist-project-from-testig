const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  const authHeader = req.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    const error = new Error('Not authenticated.');
    error.statusCode = 401;
    throw error;
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    const error = new Error('Missing JWT_SECRET environment variable.');
    error.statusCode = 500;
    throw error;
  }

  const token = authHeader.slice('Bearer '.length);
  let decodedToken;
  try {
    decodedToken = jwt.verify(token, secret);
  } catch {
    const error = new Error('Not authenticated.');
    error.statusCode = 401;
    throw error;
  }
  if (!decodedToken) {
    const error = new Error('Not authenticated.');
    error.statusCode = 401;
    throw error;
  }
  req.userId = decodedToken.userId;
  next();
};
