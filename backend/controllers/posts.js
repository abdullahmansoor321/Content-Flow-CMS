const sanitizeHtml = require('sanitize-html');
const Post = require('../models/Post');

exports.createPost = async (req, res) => {
  try {
    const { 
      title, 
      slug: customSlug,
      content, 
      excerpt,
      categories = [], 
      tags = [], 
      privacy = 'public', 
      status = 'draft', 
      attachments = [], 
      featuredImage,
      isBreaking = false,
      isFeatured = false
    } = req.body;

    // Validation
    if (!title?.trim()) {
      return res.status(400).json({ success: false, error: 'Title is required' });
    }
    if (!content?.trim()) {
      return res.status(400).json({ success: false, error: 'Content is required' });
    }
    if (status === 'published') {
      if (!excerpt?.trim()) {
        return res.status(400).json({ success: false, error: 'Excerpt is required for published posts' });
      }
      if (!categories || categories.length === 0) {
        return res.status(400).json({ success: false, error: 'At least one category is required for published posts' });
      }
    }

    // Validate categories against allowed values
    const allowedCategories = [
      'Politics', 'Technology', 'Sports', 'Entertainment', 'Business', 
      'Health', 'Science', 'World News', 'Local News', 'Opinion',
      'Lifestyle', 'Travel', 'Food', 'Fashion', 'Education',
      'Environment', 'Crime', 'Weather', 'Finance', 'Culture'
    ];
    
    const invalidCategories = categories.filter(cat => !allowedCategories.includes(cat));
    if (invalidCategories.length > 0) {
      return res.status(400).json({ 
        success: false, 
        error: `Invalid categories: ${invalidCategories.join(', ')}` 
      });
    }

    const cleanContent = sanitizeHtml(content, {
      allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img', 'h1', 'h2', 'h3', 'video', 'iframe']),
      allowedAttributes: {
        ...sanitizeHtml.defaults.allowedAttributes,
        img: ['src', 'alt', 'title', 'width', 'height'],
        iframe: ['src', 'width', 'height', 'frameborder', 'allowfullscreen'],
        video: ['src', 'width', 'height', 'controls']
      }
    });

    // Get user info from auth middleware
    const userId = (req.profile && req.profile._id) || null;
    const userUid = req.user ? req.user.uid : null;
    const userName = (req.profile && req.profile.fullName) || (req.user && req.user.email) || 'Anonymous';

    if (!userId && !userUid) {
      return res.status(401).json({ success: false, error: 'Authentication required' });
    }

    const post = new Post({
      author: userId || userUid,
      authorName: userName,
      title: title.trim(),
      slug: customSlug?.trim() || '',
      content: cleanContent,
      excerpt: excerpt?.trim() || '',
      featuredImage,
      categories,
      tags,
      privacy,
      status,
      attachments,
      isBreaking,
      isFeatured
    });

    if (status === 'published') {
      post.publishedAt = new Date();
    }

    await post.save();
    return res.status(201).json({ success: true, post });
  } catch (err) {
    console.error('Create post error:', err);
    
    // Handle validation errors
    if (err.name === 'ValidationError') {
      const errors = Object.values(err.errors).map(error => error.message);
      return res.status(400).json({ success: false, error: errors.join(', ') });
    }
    
    // Handle duplicate key errors (slug uniqueness)
    if (err.code === 11000) {
      return res.status(400).json({ success: false, error: 'A post with this URL slug already exists' });
    }
    
    return res.status(500).json({ success: false, error: 'Server error' });
  }
};

exports.getPost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, error: 'Not found' });
    
    // Try to populate author if it's an ObjectId, otherwise just return the post
    let populatedPost = post;
    try {
      if (post.author && typeof post.author === 'object' && post.author.toString().match(/^[0-9a-fA-F]{24}$/)) {
        populatedPost = await Post.findById(req.params.id).populate('author', 'fullName email');
      }
    } catch (populateErr) {
      // If populate fails, just use the original post
      console.log('Could not populate author, using original post');
    }
    
    // Increment view count for published posts
    if (post.status === 'published') {
      await Post.findByIdAndUpdate(req.params.id, { $inc: { viewCount: 1 } });
    }
    
    return res.json({ success: true, post: populatedPost });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
};

exports.getPostBySlug = async (req, res) => {
  try {
    const post = await Post.findOne({ slug: req.params.slug });
    if (!post) {
      return res.status(404).json({ success: false, error: 'Post not found' });
    }
    
    // Try to populate author if it's an ObjectId
    let populatedPost = post;
    try {
      if (post.author && typeof post.author === 'object' && post.author.toString().match(/^[0-9a-fA-F]{24}$/)) {
        populatedPost = await Post.findOne({ slug: req.params.slug }).populate('author', 'fullName email');
      }
    } catch (populateErr) {
      console.log('Could not populate author, using original post');
    }
    
    // Increment view count for published posts
    if (post.status === 'published') {
      await Post.findOneAndUpdate({ slug: req.params.slug }, { $inc: { viewCount: 1 } });
    }
    
    return res.json({ success: true, post: populatedPost });
  } catch (err) {
    console.error('Get post by slug error:', err);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
};

exports.getFeed = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const cursor = req.query.cursor;
    const category = req.query.category;
    const featured = req.query.featured === 'true';
    const breaking = req.query.breaking === 'true';
    
    const filter = { status: 'published' };
    
    if (cursor) {
      filter.createdAt = { $lt: new Date(cursor) };
    }
    
    if (category) {
      filter.categories = { $in: [category] };
    }
    
    if (featured) {
      filter.isFeatured = true;
    }
    
    if (breaking) {
      filter.isBreaking = true;
    }
    
    const sortOrder = breaking || featured ? { publishedAt: -1 } : { createdAt: -1 };
    
    const posts = await Post.find(filter)
      .sort(sortOrder)
      .limit(limit + 1)
      // include attachments and content so the feed can render images/media and content snippets
      .select('title slug excerpt content featuredImage attachments categories tags authorName publishedAt createdAt readTime viewCount isBreaking isFeatured');
    
    let next = null;
    if (posts.length > limit) {
      const lastPost = posts[limit - 1];
      next = (breaking || featured ? lastPost.publishedAt : lastPost.createdAt).toISOString();
      posts.pop();
    }
    
    return res.json({ success: true, posts, next });
  } catch (err) {
    console.error('Get feed error:', err);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
};

exports.getCategories = async (req, res) => {
  try {
    const categories = [
      'Politics', 'Technology', 'Sports', 'Entertainment', 'Business', 
      'Health', 'Science', 'World News', 'Local News', 'Opinion',
      'Lifestyle', 'Travel', 'Food', 'Fashion', 'Education',
      'Environment', 'Crime', 'Weather', 'Finance', 'Culture'
    ];
    
    // Get post counts for each category
    const categoryCounts = await Post.aggregate([
      { $match: { status: 'published' } },
      { $unwind: '$categories' },
      { $group: { _id: '$categories', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    
    const categoriesWithCounts = categories.map(category => {
      const found = categoryCounts.find(c => c._id === category);
      return {
        name: category,
        count: found ? found.count : 0
      };
    });
    
    return res.json({ success: true, categories: categoriesWithCounts });
  } catch (err) {
    console.error('Get categories error:', err);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
};

exports.publishPost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, error: 'Not found' });
    
    // ownership guard: check if user owns this post
    const userId = (req.profile && req.profile._id) || null;
    const userUid = req.user ? req.user.uid : null;
    const isAdmin = req.profile && req.profile.role === 'admin';
    
    const authorMatches = (userId && post.author.toString() === userId.toString()) || 
                         (userUid && post.author === userUid);
    
    if (!authorMatches && !isAdmin) {
      return res.status(403).json({ success: false, error: 'Forbidden' });
    }
    
    post.status = 'published';
    post.publishedAt = new Date();
    await post.save();
    return res.json({ success: true, post });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
};

// Delete a post (only owner or admin)
exports.deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, error: 'Not found' });

    const userId = (req.profile && req.profile._id) || null;
    const userUid = req.user ? req.user.uid : null;
    const isAdmin = req.profile && req.profile.role === 'admin';

    const authorMatches = (userId && post.author.toString() === userId.toString()) || 
                         (userUid && post.author === userUid);

    if (!authorMatches && !isAdmin) {
      return res.status(403).json({ success: false, error: 'Forbidden' });
    }

    // Attempt to remove associated Cloudinary assets (if public_id is available)
    try {
      const cloudinary = require('cloudinary').v2;
      cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET
      });

      // Delete attachments
      if (Array.isArray(post.attachments)) {
        for (const att of post.attachments) {
          if (att.public_id) {
            try { await cloudinary.uploader.destroy(att.public_id); } catch (e) { /* ignore */ }
          } else if (att.url) {
            // Try to heuristically extract public_id from URL
            const m = att.url.match(/\/v[0-9]+\/(.+)\.[a-zA-Z0-9]+$/);
            if (m && m[1]) {
              try { await cloudinary.uploader.destroy(m[1]); } catch (e) { /* ignore */ }
            }
          }
        }
      }

      // Delete featured image if it has public_id
      if (post.featuredImage) {
        const fi = post.featuredImage;
        if (fi.public_id) {
          try { await cloudinary.uploader.destroy(fi.public_id); } catch (e) { /* ignore */ }
        } else if (typeof fi === 'string') {
          const m = fi.match(/\/v[0-9]+\/(.+)\.[a-zA-Z0-9]+$/);
          if (m && m[1]) {
            try { await cloudinary.uploader.destroy(m[1]); } catch (e) { /* ignore */ }
          }
        }
      }
    } catch (cloudErr) {
      // Log and continue - deletion of DB record should proceed even if cloud cleanup fails
      console.warn('Cloudinary cleanup error:', cloudErr);
    }

    await Post.findByIdAndDelete(req.params.id);
    return res.json({ success: true, message: 'Post deleted' });
  } catch (err) {
    console.error('Delete post error:', err);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
};
