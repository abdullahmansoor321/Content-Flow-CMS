const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const pagesController = require('../controllers/pagesController');

// Public routes
router.get('/slug/:slug', pagesController.getPageBySlug);

// Protected routes (require authentication)
router.use(auth); // Apply auth middleware to all routes below

router.get('/', pagesController.getPages);
router.get('/:id', pagesController.getPage);
router.post('/', pagesController.createPage);
router.put('/:id', pagesController.updatePage);
router.delete('/:id', pagesController.deletePage);
router.post('/bulk-action', pagesController.bulkAction);

module.exports = router;