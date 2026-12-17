const express = require('express');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Program = require('../models/Program');

const router = express.Router();
const defaults = ['Skills', 'Mobility', 'Cardio', 'Strength', 'Muscle Growth'];
const Category = mongoose.model('ProgramCategory', new mongoose.Schema({ _id: String, name: String }));

async function getCategories() {
  const [saved, used] = await Promise.all([Category.find().sort({ name: 1 }).lean(), Program.distinct('category')]);
  const names = [...defaults, ...saved.map(({ name }) => name), ...used];
  const categories = new Map();
  for (const name of names) {
    if (typeof name !== 'string' || !name.trim()) continue;
    const key = name.trim().toLowerCase();
    if (!categories.has(key)) categories.set(key, name.trim());
  }
  return [...categories.values()];
}

router.get('/', async (_req, res) => {
  try {
    res.json(await getCategories());
  } catch {
    res.status(500).json({ message: 'Could not load categories.' });
  }
});

router.post('/', async (req, res) => {
  try {
    const token = req.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token || jwt.verify(token, process.env.JWT_SECRET).isAdmin !== true) {
      return res.status(403).json({ message: 'Sign in as an admin to add a category.' });
    }
  } catch {
    return res.status(401).json({ message: 'Sign in again as an admin to add a category.' });
  }

  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  if (!name || name.length > 60) {
    return res.status(400).json({ message: 'Enter a category name of 1 to 60 characters.' });
  }

  try {
    const key = name.toLowerCase();
    if ((await getCategories()).some((category) => category.toLowerCase() === key)) {
      return res.status(409).json({ message: 'That category already exists.' });
    }
    await Category.create({ _id: key, name });
    res.status(201).json({ name });
  } catch (error) {
    if (error?.code === 11000) return res.status(409).json({ message: 'That category already exists.' });
    res.status(500).json({ message: 'Could not save the category.' });
  }
});

module.exports = router;
