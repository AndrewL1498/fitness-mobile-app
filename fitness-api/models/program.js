const mongoose = require('mongoose');

const daySchema = new mongoose.Schema({
  day: Number,
  title: String,
  isRest: Boolean,
});

const weekSchema = new mongoose.Schema({
  week: Number,
  days: [daySchema],
});

const programSchema = new mongoose.Schema({
  _id: {
    type: String,
    default: () => new mongoose.Types.ObjectId().toHexString(),
  },
  title: String,
  category: String,
  description: String,
  frequency: String,
  time: String,
  image: String,
  workoutHeaderImage: String,
  weeks: [weekSchema],
});

module.exports = mongoose.model('Program', programSchema);
