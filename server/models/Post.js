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
    title: { type: String, required: true, trim: true, maxlength: 200 },
    content: { type: String, required: true },
    tags: [String],
    authorId: { type: Number, required: true, index: true },
    authorName: String,
    likes: [Number],
    comments: [commentSchema],
  },
  { timestamps: true }
);

postSchema.index({ title: 'text', content: 'text' });

module.exports = mongoose.model('Post', postSchema);
