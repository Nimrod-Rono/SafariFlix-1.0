const express = require('express');
const Comment = require('../models/Comment');
const Activity = require('../models/Activity');
const auth = require('../middleware/auth');

const router = express.Router();

// Get comments for a movie
router.get('/movie/:movieId', async (req, res) => {
  try {
    const comments = await Comment.find({
        movie: req.params.movieId,
        parentComment: null
      })
      .populate('user', 'username avatar')
      .populate({
        path: 'replies',
        populate: { path: 'user', select: 'username avatar' }
      })
      .sort({ createdAt: -1 });
    
    res.json(comments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add comment
router.post('/', auth, async (req, res) => {
  try {
    const { movieId, content, parentCommentId } = req.body;
    
    const comment = new Comment({
      movie: movieId,
      user: req.userId,
      content,
      parentComment: parentCommentId || null
    });
    
    await comment.save();
    
    if (parentCommentId) {
      await Comment.findByIdAndUpdate(parentCommentId, {
        $push: { replies: comment._id }
      });
    }
    
    // Create activity
    const activity = new Activity({
      user: req.userId,
      type: 'comment',
      target: comment._id,
      targetModel: 'Comment',
      description: `Commented on a movie`
    });
    await activity.save();
    
    await comment.populate('user', 'username avatar');
    res.status(201).json(comment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete comment
router.delete('/:id', auth, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }
    
    if (comment.user.toString() !== req.userId) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    
    await comment.remove();
    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;