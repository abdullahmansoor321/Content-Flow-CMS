const mongoose = require('mongoose');

const AttachmentSchema = new mongoose.Schema({
  type: { type: String, enum: ['image', 'video', 'file'], required: true },
  url: { type: String, required: true },
  name: { type: String }
}, { _id: false });

const PostSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.Mixed, required: true, index: true }, // Can be ObjectId or String (Firebase UID)
  authorName: { type: String },
  title: { type: String, required: true },
  slug: { type: String, required: true, unique: true, index: true },
  content: { type: String, required: true },
  excerpt: { type: String, maxlength: 300 },
  featuredImage: { type: String },
  attachments: [AttachmentSchema],
  privacy: { type: String, enum: ['public', 'private', 'followers'], default: 'public' },
  status: { type: String, enum: ['draft', 'published'], default: 'draft' },
  categories: [{ 
    type: String, 
    enum: [
      'Politics', 'Technology', 'Sports', 'Entertainment', 'Business', 
      'Health', 'Science', 'World News', 'Local News', 'Opinion',
      'Lifestyle', 'Travel', 'Food', 'Fashion', 'Education',
      'Environment', 'Crime', 'Weather', 'Finance', 'Culture'
    ],
    index: true 
  }],
  tags: [{ type: String, index: true }],
  reactions: { type: Map, of: Number, default: {} },
  commentsCount: { type: Number, default: 0 },
  publishedAt: { type: Date },
  readTime: { type: Number }, // Estimated reading time in minutes
  isBreaking: { type: Boolean, default: false }, // For breaking news
  isFeatured: { type: Boolean, default: false }, // For featured articles
  viewCount: { type: Number, default: 0 }
}, { timestamps: true });

PostSchema.index({ createdAt: -1 });
PostSchema.index({ slug: 1 });
PostSchema.index({ categories: 1, createdAt: -1 });
PostSchema.index({ status: 1, publishedAt: -1 });
PostSchema.index({ isFeatured: 1, publishedAt: -1 });

// Generate slug from title
PostSchema.methods.generateSlug = function() {
  let slug = this.title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Remove multiple consecutive hyphens
    .trim();
  
  // Add timestamp if slug is too short
  if (slug.length < 3) {
    slug = `post-${Date.now()}`;
  }
  
  return slug;
};

// Calculate estimated reading time
PostSchema.methods.calculateReadTime = function() {
  const wordsPerMinute = 200;
  const textContent = this.content.replace(/<[^>]*>/g, ''); // Strip HTML
  const wordCount = textContent.split(/\s+/).length;
  return Math.ceil(wordCount / wordsPerMinute);
};

// Pre-save hook to generate slug and calculate read time
PostSchema.pre('save', async function(next) {
  if (this.isNew || this.isModified('title')) {
    let baseSlug = this.generateSlug();
    let slug = baseSlug;
    let counter = 1;
    
    // Ensure slug uniqueness
    while (await this.constructor.findOne({ slug, _id: { $ne: this._id } })) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }
    
    this.slug = slug;
  }
  
  if (this.isModified('content')) {
    this.readTime = this.calculateReadTime();
  }
  
  next();
});

module.exports = mongoose.model('Post', PostSchema);
