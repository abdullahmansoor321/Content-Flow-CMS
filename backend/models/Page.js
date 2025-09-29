const mongoose = require('mongoose');

const PageSchema = new mongoose.Schema({
  title: { 
    type: String, 
    required: true,
    trim: true,
    maxlength: 200 
  },
  slug: { 
    type: String, 
    unique: true,
    trim: true,
    sparse: true // Allows null values while maintaining uniqueness
  },
  content: { 
    type: String, 
    default: '' 
  },
  status: {
    type: String,
    enum: ['draft', 'published', 'trash'],
    default: 'draft'
  },
  parentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Page',
    default: null
  },
  order: {
    type: Number,
    default: 0
  },
  template: {
    type: String,
    default: 'default'
  },
  authorId: {
    type: String,
    required: true
  },
  // Additional WordPress-like features
  excerpt: { 
    type: String, 
    maxlength: 320,
    default: '' 
  },
  featuredImage: { 
    type: String, 
    default: '' 
  },
  seoTitle: { 
    type: String, 
    maxlength: 100,
    default: '' 
  },
  metaDescription: { 
    type: String, 
    maxlength: 160,
    default: '' 
  },
  publishedAt: { 
    type: Date 
  },
  viewCount: { 
    type: Number, 
    default: 0 
  }
}, { 
  timestamps: true 
});

// Indexes for performance
PageSchema.index({ slug: 1 });
PageSchema.index({ parentId: 1, order: 1 });
PageSchema.index({ status: 1, publishedAt: -1 });
PageSchema.index({ authorId: 1 });

// Generate slug from title
PageSchema.methods.generateSlug = function() {
  return this.title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim('-');
};

// Pre-save middleware
PageSchema.pre('save', async function(next) {
  // Generate slug if not provided
  if (!this.slug && this.title) {
    this.slug = this.generateSlug();
  }
  
  // Ensure slug uniqueness
  if (this.isModified('slug') || this.isNew) {
    let baseSlug = this.slug;
    let counter = 1;
    let existingPage = await this.constructor.findOne({ 
      slug: this.slug, 
      _id: { $ne: this._id } 
    });
    
    while (existingPage) {
      this.slug = `${baseSlug}-${counter}`;
      counter++;
      existingPage = await this.constructor.findOne({ 
        slug: this.slug, 
        _id: { $ne: this._id } 
      });
    }
  }
  
  // Set publishedAt when publishing for first time
  if (this.status === 'published' && !this.publishedAt) {
    this.publishedAt = new Date();
  }
  
  next();
});

module.exports = mongoose.model('Page', PageSchema);