const express = require('express');
const multer = require('multer');
const path = require('path');
const Movie = require('../models/Movie');
const Activity = require('../models/Activity');
const auth = require('../middleware/auth');
const { google } = require('googleapis');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === 'poster') {
      cb(null, 'uploads/posters/');
    } else {
      cb(null, 'uploads/videos/');
    }
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ storage, limits: { fileSize: 100 * 1024 * 1024 } });

// Get YouTube video info
const youtube = google.youtube({
  version: 'v3',
  auth: process.env.YOUTUBE_API_KEY
});

router.get('/youtube-info', async (req, res) => {
  try {
    const { url } = req.query;
    const videoId = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&]+)/)[1];
    
    const response = await youtube.videos.list({
      part: 'snippet',
      id: videoId
    });
    
    res.json(response.data.items[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all movies
router.get('/', async (req, res) => {
  try {
    const { category, search } = req.query;
    let query = {};
    
    if (category && category !== 'All Movies') {
      query.category = category;
    }
    
    if (search) {
      query.title = { $regex: search, $options: 'i' };
    }
    
    const movies = await Movie.find(query)
      .populate('uploader', 'username avatar')
      .sort({ createdAt: -1 });
    
    res.json(movies);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single movie
router.get('/:id', async (req, res) => {
  try {
    const movie = await Movie.findById(req.params.id)
      .populate('uploader', 'username avatar');
    
    if (!movie) {
      return res.status(404).json({ error: 'Movie not found' });
    }
    
    movie.views += 1;
    await movie.save();
    
    res.json(movie);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Upload movie
router.post('/', auth, upload.fields([{ name: 'poster', maxCount: 1 }, { name: 'video', maxCount: 1 }]), async (req, res) => {
  try {
    const { title, description, category, trailerUrl } = req.body;
    
    const movie = new Movie({
      title,
      description,
      category,
      trailerUrl,
      poster: `/uploads/posters/${req.files['poster'][0].filename}`,
      videoUrl: `/uploads/videos/${req.files['video'][0].filename}`,
      uploader: req.userId
    });
    
    await movie.save();
    
    // Create activity
    const activity = new Activity({
      user: req.userId,
      type: 'upload',
      target: movie._id,
      targetModel: 'Movie',
      description: `Uploaded new movie: ${title}`
    });
    await activity.save();
    
    res.status(201).json(movie);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete movie
router.delete('/:id', auth, async (req, res) => {
  try {
    const movie = await Movie.findById(req.params.id);
    
    if (!movie) {
      return res.status(404).json({ error: 'Movie not found' });
    }
    
    if (movie.uploader.toString() !== req.userId) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    
    await movie.remove();
    res.json({ message: 'Movie deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;