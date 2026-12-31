const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    authorId: Number,
    authorName: String,
    text: { type: String, required: true, maxlength: 1000 },
  },
  { timestamps: true }
);

const postSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Please add a title'], trim: true, maxlength: 200 },
    // Plain text, used for search and previews. Drafts may still be empty.
    content: {
      type: String,
      default: '',
      required: [function () { return this.status !== 'draft'; }, 'Please write something first'],
    },
    html: { type: String, default: null }, // formatted version; null for older plain text stories
    coverUrl: { type: String, default: null },
    status: { type: String, enum: ['draft', 'published'], default: 'published' },
    publishedAt: { type: Date, default: null },
    tags: [String],
    authorId: { type: Number, required: true, index: true },
    authorName: String,
    likes: [Number],
    comments: [commentSchema],
  },
  { timestamps: true }
);

postSchema.index({ publishedAt: -1 });

// Stories written before drafts existed have no status or publish date
postSchema.statics.upgradeOldPosts = function () {
  return this.collection.updateMany({ status: { $exists: false } }, [
    { $set: { status: 'published', publishedAt: '$createdAt' } },
  ]);
};

module.exports = mongoose.model('Post', postSchema);
