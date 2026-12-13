const mongoose = require('mongoose');
const app = require('../app');

let connection;

module.exports = async function handler(request, response) {
  if (mongoose.connection.readyState !== 1) {
    connection ||= mongoose.connect(process.env.MONGODB_URI);
    await connection;
  }
  return app(request, response);
};
