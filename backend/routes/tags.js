const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const { 
  searchTags, 
  getTags, 
  createTag, 
  promoteToOfficial, 
  deleteTag,
  bulkProcessTags 
} = require('../controllers/tags');

// Public routes
router.get('/search', searchTags);
router.get('/', getTags);

// Protected routes - require authentication
router.post('/', auth, createTag);

// Admin only routes
router.put('/:id/official', auth, requireRole('admin'), promoteToOfficial);
router.delete('/:id', auth, requireRole('admin'), deleteTag);
router.post('/bulk-process', auth, requireRole('admin'), bulkProcessTags);

module.exports = router;