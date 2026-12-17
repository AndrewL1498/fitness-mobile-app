const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
const parseJson = express.json();
app.use((req, res, next) => {
  if (req.method === 'PUT' && /^\/api\/programs\/[^/]+\/(image|workout-header)\/?$/i.test(req.path)) return next();
  parseJson(req, res, next);
});
app.use('/api/auth', require('./routes/auth'));

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to MongoDB!'))
  .catch((err) => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/programs', require('./routes/programs'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/workouts', require('./routes/workouts'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
