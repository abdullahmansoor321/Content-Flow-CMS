const express = require('express');
const router = express.Router();
const requireRole = require('../middleware/requireRole');
const usersController = require('../controllers/usersController');

// GET /users/me - fetch own profile
router.get('/me', usersController.getMe);

// POST /users - create profile (with first-user-admin logic)
router.post('/', usersController.createUser);

// PUT /users/:uid - update own profile (or admin can update any)
router.put('/:uid', usersController.updateUser);

// GET /users/list - admin only, list all users
router.get('/list', requireRole('admin'), usersController.listUsers);

// PUT /users/promote/:uid - admin only, promote user to admin
router.put('/promote/:uid', requireRole('admin'), usersController.promoteUser);

// PUT /users/demote/:uid - admin only, demote admin to user
router.put('/demote/:uid', requireRole('admin'), usersController.demoteUser);

module.exports = router;
