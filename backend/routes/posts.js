const express = require('express');
const router = express.Router();
const posts = require('../controllers/posts');
const auth = require('../middleware/auth');

router.get('/feed', posts.getFeed);
router.get('/categories', posts.getCategories);
router.get('/slug/:slug', posts.getPostBySlug);
router.get('/:id', posts.getPost);

router.post('/', auth, posts.createPost);
router.put('/:id', auth, posts.updatePost);
router.post('/:id/publish', auth, posts.publishPost);
router.delete('/:id', auth, posts.deletePost);

module.exports = router;
