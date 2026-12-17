const express = require('express');
const jwt = require('jsonwebtoken');
const router = express.Router();
const Program = require('../models/Program');
const Workout = require('../models/Workout');

// Get all programs
// Get all programs
router.get('/', async (req, res) => {
  try {
    const escapedCategory = String(req.query.category ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const filter = req.query.category
      ? { category: { $regex: `^${escapedCategory}$`, $options: 'i' } }
      : {};
    const fields = req.query.category ? '-workoutHeaderImage' : '-image -workoutHeaderImage';
    const programs = await Program.find(filter).select(fields);
    res.json(programs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get one program by id
router.get('/:id', async (req, res) => {
  try {
    const program = await Program.findOne({ _id: req.params.id }).select('-workoutHeaderImage').lean();
    if (!program) return res.status(404).json({ message: 'Program not found' });
    const workoutIds = (program.weeks ?? []).flatMap(({ week, days }) =>
      (days ?? [])
        .filter((day) => !day.isRest)
        .map((day) => `${program._id}-w${week}-d${day.day}`)
    );
    const workouts = await Workout.find({ _id: { $in: workoutIds } }).select('title').lean();
    const workoutTitles = Object.fromEntries(workouts.map(({ _id, title }) => [_id, title]));
    res.json({ ...program, workoutTitles });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Create a program
router.post('/', async (req, res) => {
  const program = new Program(req.body);
  try {
    const newProgram = await program.save();
    res.status(201).json(newProgram);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.get('/:id/workout-header', async (req, res) => {
  try {
    const program = await Program.findById(req.params.id).select('workoutHeaderImage').lean();
    if (!program) return res.sendStatus(404);
    res.set('Cache-Control', 'no-store').json({ image: program.workoutHeaderImage ?? null });
  } catch {
    res.sendStatus(500);
  }
});

router.put(['/:id/image', '/:id/workout-header'], (req, res, next) => {
  try {
    const token = req.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token || jwt.verify(token, process.env.JWT_SECRET).isAdmin !== true) {
      return res.status(403).json({ message: 'Sign in as an admin to change the program photo.' });
    }
    next();
  } catch {
    res.status(401).json({ message: 'Your session expired. Sign in again to change the program photo.' });
  }
}, express.json({ limit: '1mb' }), async (req, res) => {
  const image = req.body?.image;
  if (typeof image !== 'string' || image.length > 900_000 ||
      !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(image)) {
    return res.status(400).json({ message: 'Choose a supported photo under the upload size limit.' });
  }

  try {
    const field = /\/workout-header\/?$/i.test(req.path)
      ? 'workoutHeaderImage'
      : 'image';
    const program = await Program.findByIdAndUpdate(req.params.id, { $set: { [field]: image } }).select('_id');
    if (!program) return res.status(404).json({ message: 'Program not found.' });
    res.status(204).end();
  } catch {
    res.status(500).json({ message: 'Could not save the program photo.' });
  }
});

// Update a program
router.patch('/:id', async (req, res) => {
  try {
    if (Object.hasOwn(req.body ?? {}, 'image') || Object.hasOwn(req.body ?? {}, 'workoutHeaderImage')) {
      return res.status(400).json({ message: 'Use the program image endpoint to change a photo.' });
    }
    const program = await Program.findOne({ _id: req.params.id });
    if (!program) return res.status(404).json({ message: 'Program not found' });
    program.set(req.body);
    const updatedProgram = await program.save();
    res.json(updatedProgram);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Delete a program
router.delete('/:id', async (req, res) => {
  try {
    const token = req.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token || jwt.verify(token, process.env.JWT_SECRET).isAdmin !== true) {
      return res.status(403).json({ message: 'Sign in as an admin to delete a program.' });
    }
  } catch {
    return res.status(401).json({ message: 'Sign in again as an admin to delete a program.' });
  }

  try {
    await Program.deleteOne({ _id: req.params.id });
    res.sendStatus(204);
  } catch {
    res.status(500).json({ message: 'Could not delete the program.' });
  }
});

module.exports = router;
