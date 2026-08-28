const express = require('express');
const router = express.Router();
const clerkAuth = require('../middleware/clerkAuth');
const { getUsers, createUser, syncUser } = require('../controllers/userController');

// @route   GET api/users
// @desc    Get all users from MongoDB
// @access  Private
router.get('/', clerkAuth, getUsers);

// @route   POST api/users
// @desc    Create a new user (Clerk + MongoDB)
// @access  Private
router.post('/', clerkAuth, createUser);

// @route   POST api/users/sync
// @desc    Sync authenticated user from frontend to MongoDB
// @access  Private
router.post('/sync', clerkAuth, syncUser);

module.exports = router;

