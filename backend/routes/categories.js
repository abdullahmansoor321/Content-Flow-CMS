const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categories');
const auth = require('../middleware/auth');

// Admin-only routes
router.get('/', categoryController.listCategories);
router.post('/', auth, categoryController.createCategory);
router.delete('/:id', auth, categoryController.deleteCategory);

module.exports = router;