const express = require('express');
const auth = require('../middleware/auth');
const Message = require('../models/Message');
const User = require('../models/User');

const router = express.Router();

router.get('/users', auth, async (req, res) => {
  const users = await User.find({ _id: { $ne: req.userId } }).select('-password');
  res.json(users);
});

router.get('/:otherId', auth, async (req, res) => {
  const msgs = await Message.find({
    $or: [
      { sender: req.userId, receiver: req.params.otherId },
      { sender: req.params.otherId, receiver: req.userId },
    ],
  }).sort({ createdAt: 1 });
  res.json(msgs);
});

module.exports = router;