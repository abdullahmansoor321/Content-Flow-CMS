const Page = require('../models/Page');
const User = require('../models/User');

// GET /pages - List all pages with filters and search
exports.getPages = async (req, res) => {
  try {
    const { 
      status = 'all', 
      search = '',
      limit = 50,
      page = 1,
      sortBy = 'updatedAt',
      sortOrder = 'desc'
    } = req.query;

    // Build filter
    const filter = {};
    if (status !== 'all') {
      filter.status = status;
    }
    if (search) {
      filter.$or = [
        { title: new RegExp(search, 'i') },
        { content: new RegExp(search, 'i') },
        { slug: new RegExp(search, 'i') }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    const pages = await Page.find(filter)
      .populate('parentId', 'title slug')
      .sort(sort)
      .limit(parseInt(limit))
      .skip(skip);

    // attach minimal author info to each page (uid, fullName, email)
    const authorUids = [...new Set(pages.map(p => p.authorId).filter(Boolean))];
    let pagesWithAuthor = pages;
    if (authorUids.length > 0) {
      const users = await User.find({ uid: { $in: authorUids } }).select('uid fullName email');
      const userMap = users.reduce((m, u) => {
        m[u.uid] = u;
        return m;
      }, {});
      pagesWithAuthor = pages.map(p => {
        const obj = p.toObject ? p.toObject() : p;
        obj.author = userMap[obj.authorId] ? { uid: userMap[obj.authorId].uid, fullName: userMap[obj.authorId].fullName, email: userMap[obj.authorId].email } : null;
        return obj;
      });
    }

    const total = await Page.countDocuments(filter);
    
    // Get status counts for filters
    const statusCounts = await Page.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const counts = statusCounts.reduce((acc, stat) => {
      acc[stat._id] = stat.count;
      return acc;
    }, {});

    res.json({ 
      success: true, 
      pages: pagesWithAuthor,
      pagination: {
        current: parseInt(page),
        total: Math.ceil(total / parseInt(limit)),
        count: total
      },
      statusCounts: counts
    });
  } catch (err) {
    console.error('Get pages error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch pages' });
  }
};

// GET /pages/:id - Get single page by ID
exports.getPage = async (req, res) => {
  try {
    const page = await Page.findById(req.params.id)
      .populate('parentId', 'title slug');
    
    if (!page) {
      return res.status(404).json({ success: false, error: 'Page not found' });
    }

    // Get children for hierarchy context
    const children = await Page.find({ parentId: page._id })
      .select('title slug status order')
      .sort({ order: 1, title: 1 });

    res.json({ success: true, page: { ...page.toObject(), children } });
  } catch (err) {
    console.error('Get page error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch page' });
  }
};

// GET /pages/slug/:slug - Get published page by slug (public endpoint)
exports.getPageBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const page = await Page.findOne({ 
      slug: slug,
      status: 'published'
    })
    .populate('parentId', 'title slug');
    
    if (!page) {
      return res.status(404).json({ success: false, error: 'Page not found' });
    }

  // Increment view count
  await Page.findByIdAndUpdate(page._id, { $inc: { viewCount: 1 } });

    res.json({ success: true, page });
  } catch (err) {
    console.error('Get page by slug error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch page' });
  }
};

// POST /pages - Create new page
exports.createPage = async (req, res) => {
  try {
    const {
      title,
      slug,
      content = '',
      status = 'draft',
      parentId = null,
      order = 0,
      template = 'default',
      excerpt = '',
      featuredImage = '',
      seoTitle = '',
      metaDescription = ''
    } = req.body;

    if (!title?.trim()) {
      return res.status(400).json({ success: false, error: 'Title is required' });
    }

    // Validate parent exists if provided
    if (parentId) {
      const parent = await Page.findById(parentId);
      if (!parent) {
        return res.status(400).json({ success: false, error: 'Parent page not found' });
      }
    }

    // Get author ID from Firebase token
    const authorId = req.user.uid;

    const page = new Page({
      title: title.trim(),
      slug: slug?.trim() || '',
      content,
      status,
      parentId: parentId || null,
      order: parseInt(order) || 0,
      template,
      authorId,
      excerpt,
      featuredImage,
      seoTitle,
      metaDescription
    });

    await page.save();
    
    // Populate relations for response
    await page.populate('parentId', 'title slug');

    res.status(201).json({ success: true, page });
  } catch (err) {
    console.error('Create page error:', err);
    if (err.code === 11000) {
      const field = Object.keys(err.keyPattern)[0];
      return res.status(400).json({ 
        success: false, 
        error: `${field === 'slug' ? 'URL slug' : 'Field'} already exists` 
      });
    }
    res.status(500).json({ success: false, error: 'Failed to create page' });
  }
};

// PUT /pages/:id - Update page
exports.updatePage = async (req, res) => {
  try {
    const page = await Page.findById(req.params.id);
    if (!page) {
      return res.status(404).json({ success: false, error: 'Page not found' });
    }

    // Check permissions (only author or admin can edit)
    if (page.authorId !== req.user.uid && req.profile?.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Permission denied' });
    }

    const {
      title,
      slug,
      content,
      status,
      parentId,
      order,
      template,
      excerpt,
      featuredImage,
      seoTitle,
      metaDescription
    } = req.body;

    // Validate parent (prevent circular references)
    if (parentId && parentId !== page._id.toString()) {
      const parent = await Page.findById(parentId);
      if (!parent) {
        return res.status(400).json({ success: false, error: 'Parent page not found' });
      }
      
      // Check for circular reference
      let currentParent = parent;
      while (currentParent && currentParent.parentId) {
        if (currentParent.parentId.toString() === page._id.toString()) {
          return res.status(400).json({ 
            success: false, 
            error: 'Cannot set parent: would create circular reference' 
          });
        }
        currentParent = await Page.findById(currentParent.parentId);
      }
    }

    // Update fields
    if (title !== undefined) page.title = title.trim();
    if (slug !== undefined) page.slug = slug.trim();
    if (content !== undefined) page.content = content;
    if (status !== undefined) page.status = status;
    if (parentId !== undefined) page.parentId = parentId || null;
    if (order !== undefined) page.order = parseInt(order) || 0;
    if (template !== undefined) page.template = template;
    if (excerpt !== undefined) page.excerpt = excerpt;
    if (featuredImage !== undefined) page.featuredImage = featuredImage;
    if (seoTitle !== undefined) page.seoTitle = seoTitle;
    if (metaDescription !== undefined) page.metaDescription = metaDescription;

    await page.save();
    
    // Populate relations for response
    await page.populate('parentId', 'title slug');

    res.json({ success: true, page });
  } catch (err) {
    console.error('Update page error:', err);
    if (err.code === 11000) {
      return res.status(400).json({ success: false, error: 'URL slug already exists' });
    }
    res.status(500).json({ success: false, error: 'Failed to update page' });
  }
};

// DELETE /pages/:id - Soft delete (move to trash)
exports.deletePage = async (req, res) => {
  try {
    const page = await Page.findById(req.params.id);
    if (!page) {
      return res.status(404).json({ success: false, error: 'Page not found' });
    }

    // Check permissions
    if (page.authorId !== req.user.uid && req.profile?.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Permission denied' });
    }

    // Check for child pages
    const childCount = await Page.countDocuments({ parentId: page._id });
    if (childCount > 0) {
      return res.status(400).json({ 
        success: false, 
        error: `Cannot delete page: it has ${childCount} child page(s). Delete child pages first.` 
      });
    }

    // Soft delete - move to trash
    page.status = 'trash';
    await page.save();

    res.json({ success: true, message: 'Page moved to trash' });
  } catch (err) {
    console.error('Delete page error:', err);
    res.status(500).json({ success: false, error: 'Failed to delete page' });
  }
};

// POST /pages/bulk-action - Bulk operations
exports.bulkAction = async (req, res) => {
  try {
    const { action, pageIds } = req.body;
    
    if (!action || !Array.isArray(pageIds) || pageIds.length === 0) {
      return res.status(400).json({ success: false, error: 'Invalid bulk action request' });
    }

    const isAdmin = req.profile?.role === 'admin';
    
    // Filter pages user has permission to modify
    const filter = { 
      _id: { $in: pageIds },
      ...(isAdmin ? {} : { authorId: req.user.uid })
    };

    const pages = await Page.find(filter);
    let result = {};
    
    switch (action) {
      case 'publish':
        await Page.updateMany(filter, { 
          status: 'published', 
          publishedAt: new Date() 
        });
        result = { message: `${pages.length} pages published` };
        break;
        
      case 'draft':
        await Page.updateMany(filter, { status: 'draft' });
        result = { message: `${pages.length} pages moved to draft` };
        break;
        
      case 'trash':
        // Check for child pages
        const pagesWithChildren = await Page.find({
          parentId: { $in: pages.map(p => p._id) }
        }).distinct('parentId');
        
        if (pagesWithChildren.length > 0) {
          return res.status(400).json({
            success: false,
            error: 'Cannot delete pages that have child pages'
          });
        }
        
        await Page.updateMany(filter, { status: 'trash' });
        result = { message: `${pages.length} pages moved to trash` };
        break;
        
      case 'restore':
        await Page.updateMany(filter, { status: 'draft' });
        result = { message: `${pages.length} pages restored` };
        break;
        
      default:
        return res.status(400).json({ success: false, error: 'Invalid action' });
    }

    res.json({ success: true, ...result });
  } catch (err) {
    console.error('Bulk action error:', err);
    res.status(500).json({ success: false, error: 'Failed to perform bulk action' });
  }
};