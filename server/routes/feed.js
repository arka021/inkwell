const express = require('express');
const mongoose = require('mongoose');
const FeedPost = require('../models/FeedPost');
const auth = require('../middleware/auth');
const { upload, publicPath, removeUpload } = require('../middleware/upload');
const { getUsersByIds } = require('../config/mysql');

const router = express.Router();
const PAGE_SIZE = 10;

// Adds each author's current name and profile picture (kept in MySQL) to posts and comments
async function withAuthors(posts) {
  const list = posts.map((p) => p.toObject());
  const ids = list.flatMap((p) => [p.authorId, ...p.comments.map((c) => c.authorId)]);
  const users = await getUsersByIds(ids);
  const decorate = (item) => {
    const u = users.get(item.authorId);
    return { ...item, authorName: u?.username ?? item.authorName, authorAvatar: u?.avatarUrl ?? null };
  };
  return list.map((p) => ({ ...decorate(p), comments: p.comments.map(decorate) }));
}

async function findPost(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(404).json({ message: 'Post not found' });
    return null;
  }
  const post = await FeedPost.findById(req.params.id);
  if (!post) res.status(404).json({ message: 'Post not found' });
  return post;
}

// Everyone's posts, newest first. Pass ?author=<id> to see one person's posts.
router.get('/', async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const filter = {};
  const author = parseInt(req.query.author, 10);
  if (author) filter.authorId = author;

  const [posts, total] = await Promise.all([
    FeedPost.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE),
    FeedPost.countDocuments(filter),
  ]);
  res.json({ posts: await withAuthors(posts), total, pages: Math.ceil(total / PAGE_SIZE) });
});

// Create a post: multipart form with "text" and/or an "image" file
router.post('/', auth, upload.single('image'), async (req, res) => {
  const text = (req.body.text || '').trim();
  if (!text && !req.file) {
    return res.status(400).json({ message: 'Write something or add a photo' });
  }
  const post = await FeedPost.create({
    authorId: req.user.id,
    authorName: req.user.username,
    text,
    imageUrl: publicPath(req.file),
  });
  const [result] = await withAuthors([post]);
  res.status(201).json(result);
});

router.delete('/:id', auth, async (req, res) => {
  const post = await findPost(req, res);
  if (!post) return;
  if (post.authorId !== req.user.id) {
    return res.status(403).json({ message: 'You can only delete your own posts' });
  }
  await post.deleteOne();
  removeUpload(post.imageUrl);
  res.json({ message: 'Post deleted' });
});

router.post('/:id/like', auth, async (req, res) => {
  const post = await findPost(req, res);
  if (!post) return;
  const index = post.likes.indexOf(req.user.id);
  if (index >= 0) post.likes.splice(index, 1);
  else post.likes.push(req.user.id);
  await post.save();
  res.json({ likes: post.likes });
});

router.post('/:id/comments', auth, async (req, res) => {
  const post = await findPost(req, res);
  if (!post) return;
  const text = req.body.text?.trim();
  if (!text) return res.status(400).json({ message: 'Comment cannot be empty' });

  post.comments.push({ authorId: req.user.id, authorName: req.user.username, text });
  await post.save();
  const [result] = await withAuthors([post]);
  res.status(201).json(result.comments.at(-1));
});

module.exports = router;
