const mongoose = require('mongoose');

async function connectDatabaseUnique() {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error('MONGODB_URI is not defined in environment variables');
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(mongoUri);

  // eslint-disable-next-line no-console
  console.log('MongoDB connected successfully');
}

module.exports = connectDatabaseUnique;

