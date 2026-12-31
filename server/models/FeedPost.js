const mongoose = require('mongoose');

const feedCommentSchema = new mongoose.Schema(
  {
    authorId: Number,
    authorName: String,
    text: { type: String, required: true, maxlength: 1000 },
  },
  { timestamps: true }
);

// A Facebook-style status update: some text, an optional photo, or both
const feedPostSchema = new mongoose.Schema(
  {
    authorId: { type: Number, required: true, index: true },
    authorName: String,
    text: { type: String, trim: true, maxlength: 5000, default: '' },
    imageUrl: { type: String, default: null },
    editedAt: { type: Date, default: null },
    likes: [Number],
    comments: [feedCommentSchema],
  },
  { timestamps: true }
);

feedPostSchema.index({ createdAt: -1 });

module.exports = mongoose.model('FeedPost', feedPostSchema);
