const Tag = require('../models/Tag');

// GET /tags/search?q=query - search tags for autocomplete
async function searchTags(req, res) {
  try {
    const { q } = req.query;
    if (!q || q.length < 2) {
      return res.json({ tags: [] });
    }
    
    const tags = await Tag.find({
      name: { $regex: q.toLowerCase(), $options: 'i' }
    })
    .sort({ isOfficial: -1, usageCount: -1 })
    .limit(10)
    .select('name displayName usageCount isOfficial');
    
    res.json({ tags });
  } catch (err) {
    console.error('Search tags error:', err);
    res.status(500).json({ error: 'Server error' });
  }
}

// GET /tags - get popular/all tags
async function getTags(req, res) {
  try {
    const { filter = 'popular', limit = 50 } = req.query;
    let query = {};
    let sort = {};

    switch (filter) {
      case 'official':
        query.isOfficial = true;
        sort = { usageCount: -1 };
        break;
      case 'user-created':
        query.isOfficial = false;
        sort = { usageCount: -1 };
        break;
      case 'all':
        sort = { name: 1 };
        break;
      default: // popular
        sort = { usageCount: -1 };
    }

    const tags = await Tag.find(query)
      .sort(sort)
      .limit(parseInt(limit))
      .select('name displayName usageCount isOfficial createdAt');
    
    res.json(tags);
  } catch (err) {
    console.error('Get tags error:', err);
    res.status(500).json({ error: 'Server error' });
  }
}

// POST /tags - create new tag (usage count managed automatically by posts controller)
async function createTag(req, res) {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Tag name is required' });
    }

    const normalizedName = name.toLowerCase().trim();
    const displayName = name.trim();
    
    let tag = await Tag.findOne({ name: normalizedName });
    
    if (!tag) {
      // Create new tag with 0 usage count (will be incremented by posts controller when used)
      tag = new Tag({
        name: normalizedName,
        displayName: displayName,
        usageCount: 0,
        createdBy: req.user?.uid || 'system'
      });
      await tag.save();
    }
    
    res.json(tag);
  } catch (err) {
    console.error('Create tag error:', err);
    if (err.code === 11000) {
      // Duplicate key error - tag was created by another request
      const tag = await Tag.findOne({ name: req.body.name.toLowerCase().trim() });
      return res.json(tag);
    }
    res.status(500).json({ error: 'Server error' });
  }
}

// PUT /tags/:id/official - promote tag to official (admin only)
async function promoteToOfficial(req, res) {
  try {
    const tag = await Tag.findByIdAndUpdate(
      req.params.id,
      { isOfficial: true },
      { new: true }
    );
    
    if (!tag) {
      return res.status(404).json({ error: 'Tag not found' });
    }
    
    res.json(tag);
  } catch (err) {
    console.error('Promote tag error:', err);
    res.status(500).json({ error: 'Server error' });
  }
}

// DELETE /tags/:id - delete tag (admin only)
async function deleteTag(req, res) {
  try {
    const tag = await Tag.findByIdAndDelete(req.params.id);
    
    if (!tag) {
      return res.status(404).json({ error: 'Tag not found' });
    }
    
    res.json({ message: 'Tag deleted', tag });
  } catch (err) {
    console.error('Delete tag error:', err);
    res.status(500).json({ error: 'Server error' });
  }
}


// POST /tags/bulk-process - bulk operations (admin only)
async function bulkProcessTags(req, res) {
  try {
    const { action, tagIds } = req.body;
    
    switch (action) {
      case 'delete-unused':
        const result = await Tag.deleteMany({ usageCount: 0 });
        return res.json({ message: `Deleted ${result.deletedCount} unused tags` });
        
      case 'promote-official':
        await Tag.updateMany(
          { _id: { $in: tagIds } },
          { isOfficial: true }
        );
        return res.json({ message: `Promoted ${tagIds.length} tags to official` });
        
      case 'delete-selected':
        const deleteResult = await Tag.deleteMany({ _id: { $in: tagIds } });
        return res.json({ message: `Deleted ${deleteResult.deletedCount} tags` });
        
      default:
        return res.status(400).json({ error: 'Invalid action' });
    }
  } catch (err) {
    console.error('Bulk process tags error:', err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = {
  searchTags,
  getTags,
  createTag,
  promoteToOfficial,
  deleteTag,
  bulkProcessTags
};