const express = require('express');
const Post = require('../models/Post');
const auth = require('../middleware/auth');

const router = express.Router();
const PAGE_SIZE = 6;

// List posts with optional search, tag filter and pagination
router.get('/', async (req, res) => {
  const { search, tag } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);

  const filter = {};
  if (search) filter.$text = { $search: search };
  if (tag) filter.tags = tag;

  const [posts, total] = await Promise.all([
    Post.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE),
    Post.countDocuments(filter),
  ]);
  res.json({ posts, total, pages: Math.ceil(total / PAGE_SIZE) });
});

router.get('/:id', async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });
  res.json(post);
});

router.post('/', auth, async (req, res) => {
  const { title, content, tags = [] } = req.body;
  const post = await Post.create({
    title,
    content,
    tags,
    authorId: req.user.id,
    authorName: req.user.username,
  });
  res.status(201).json(post);
});

// Only the author can edit or delete
async function findOwnPost(req, res) {
  const post = await Post.findById(req.params.id);
  if (!post) {
    res.status(404).json({ message: 'Post not found' });
    return null;
  }
  if (post.authorId !== req.user.id) {
    res.status(403).json({ message: 'You can only change your own posts' });
    return null;
  }
  return post;
}

router.put('/:id', auth, async (req, res) => {
  const post = await findOwnPost(req, res);
  if (!post) return;
  const { title, content, tags } = req.body;
  if (title !== undefined) post.title = title;
  if (content !== undefined) post.content = content;
  if (tags !== undefined) post.tags = tags;
  await post.save();
  res.json(post);
});

router.delete('/:id', auth, async (req, res) => {
  const post = await findOwnPost(req, res);
  if (!post) return;
  await post.deleteOne();
  res.json({ message: 'Post deleted' });
});

router.post('/:id/like', auth, async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });

  const index = post.likes.indexOf(req.user.id);
  if (index >= 0) post.likes.splice(index, 1);
  else post.likes.push(req.user.id);
  await post.save();

  res.json({ likes: post.likes.length, liked: index < 0 });
});

router.post('/:id/comments', auth, async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });
  if (!req.body.text?.trim()) return res.status(400).json({ message: 'Comment cannot be empty' });

  post.comments.push({
    authorId: req.user.id,
    authorName: req.user.username,
    text: req.body.text.trim(),
  });
  await post.save();
  res.status(201).json(post.comments.at(-1));
});

module.exports = router;
