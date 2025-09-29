const mongoose = require('mongoose');

const TagSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    maxlength: 30
  },
  displayName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 30
  },
  usageCount: {
    type: Number,
    default: 0
  },
  isOfficial: {
    type: Boolean,
    default: false
  },
  createdBy: {
    type: String, // uid or 'system'
    default: 'system'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

TagSchema.index({ name: 1 });
TagSchema.index({ usageCount: -1 });
TagSchema.index({ isOfficial: 1, usageCount: -1 });

module.exports = mongoose.model('Tag', TagSchema);