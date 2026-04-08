const express = require('express');
const User = require('../models/User');
const Movie = require('../models/Movie');
const Activity = require('../models/Activity');
const auth = require('../middleware/auth');

const router = express.Router();

// Get user profile
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('followers', 'username avatar')
      .populate('following', 'username avatar');
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const uploadedMovies = await Movie.find({ uploader: user._id });
    const activities = await Activity.find({ user: user._id })
      .sort({ createdAt: -1 })
      .limit(20);
    
    res.json({ user, uploadedMovies, activities });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update profile
router.put('/profile', auth, async (req, res) => {
  try {
    const { bio, avatar } = req.body;
    const user = await User.findByIdAndUpdate(
      req.userId,
      { bio, avatar },
      { new: true }
    ).select('-password');
    
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Follow user
router.post('/follow/:userId', auth, async (req, res) => {
  try {
    if (req.params.userId === req.userId) {
      return res.status(400).json({ error: 'Cannot follow yourself' });
    }
    
    const userToFollow = await User.findById(req.params.userId);
    const currentUser = await User.findById(req.userId);
    
    if (!userToFollow) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    if (currentUser.following.includes(req.params.userId)) {
      return res.status(400).json({ error: 'Already following this user' });
    }
    
    currentUser.following.push(req.params.userId);
    userToFollow.followers.push(req.userId);
    
    await currentUser.save();
    await userToFollow.save();
    
    // Create activity
    const activity = new Activity({
      user: req.userId,
      type: 'follow',
      target: userToFollow._id,
      targetModel: 'User',
      description: `Started following ${userToFollow.username}`
    });
    await activity.save();
    
    res.json({ message: 'User followed successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Unfollow user
router.post('/unfollow/:userId', auth, async (req, res) => {
  try {
    const userToUnfollow = await User.findById(req.params.userId);
    const currentUser = await User.findById(req.userId);
    
    if (!userToUnfollow) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    currentUser.following = currentUser.following.filter(
      id => id.toString() !== req.params.userId
    );
    userToUnfollow.followers = userToUnfollow.followers.filter(
      id => id.toString() !== req.userId
    );
    
    await currentUser.save();
    await userToUnfollow.save();
    
    res.json({ message: 'User unfollowed successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get activity feed
router.get('/feed/activity', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    const following = user.following;
    
    const activities = await Activity.find({
      user: { $in: [...following, req.userId] }
    })
      .populate('user', 'username avatar')
      .sort({ createdAt: -1 })
      .limit(50);
    
    res.json(activities);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;