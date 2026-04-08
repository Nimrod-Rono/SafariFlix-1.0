const express = require('express');
const Review = require('../models/Review');
const Movie = require('../models/Movie');
const Activity = require('../models/Activity');
const auth = require('../middleware/auth');

const router = express.Router();

// Get reviews for a movie
router.get('/movie/:movieId', async (req, res) => {
  try {
    const reviews = await Review.find({ movie: req.params.movieId })
      .populate('user', 'username avatar')
      .sort({ createdAt: -1 });
    
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add review
router.post('/', auth, async (req, res) => {
  try {
    const { movieId, rating, content } = req.body;
    
    const existingReview = await Review.findOne({ movie: movieId, user: req.userId });
    if (existingReview) {
      return res.status(400).json({ error: 'You have already reviewed this movie' });
    }
    
    const review = new Review({
      movie: movieId,
      user: req.userId,
      rating,
      content
    });
    
    await review.save();
    
    // Update movie average rating
    const reviews = await Review.find({ movie: movieId });
    const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
    await Movie.findByIdAndUpdate(movieId, { averageRating: avgRating });
    
    // Create activity
    const movie = await Movie.findById(movieId);
    const activity = new Activity({
      user: req.userId,
      type: 'review',
      target: review._id,
      targetModel: 'Review',
      description: `Reviewed movie: ${movie.title} (${rating}/5)`
    });
    await activity.save();
    
    res.status(201).json(review);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete review
router.delete('/:id', auth, async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    
    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }
    
    if (review.user.toString() !== req.userId) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    
    await review.remove();
    
    // Update movie average rating
    const reviews = await Review.find({ movie: review.movie });
    const avgRating = reviews.length > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;
    await Movie.findByIdAndUpdate(review.movie, { averageRating: avgRating });
    
    res.json({ message: 'Review deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;