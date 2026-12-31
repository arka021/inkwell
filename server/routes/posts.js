const express = require('express');
const Post = require('../models/Post');
const auth = require('../middleware/auth');
const objectId = require('../middleware/objectId');
const { withAuthors } = require('../utils/authors');
const { toggleLike } = require('../utils/likes');
const { cleanTags, escapeRegex } = require('../utils/validate');

const router = express.Router();
const PAGE_SIZE = 6;

router.param('id', objectId);

// List posts with optional search, tag filter and pagination
router.get('/', async (req, res) => {
  const search = String(req.query.search || '').trim().slice(0, 100);
  const tag = String(req.query.tag || '').trim();
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);

  const filter = {};
  if (search) {
    // Matches parts of words too, so results appear while typing
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: pattern }, { content: pattern }, { tags: pattern }];
  }
  if (tag) filter.tags = tag;

  const [posts, total] = await Promise.all([
    Post.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE),
    Post.countDocuments(filter),
  ]);
  res.json({ posts: await withAuthors(posts), total, pages: Math.ceil(total / PAGE_SIZE) });
});

router.get('/:id', async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });
  const [result] = await withAuthors([post]);
  res.json(result);
});

router.post('/', auth, async (req, res) => {
  const { title, content, tags } = req.body;
  const post = await Post.create({
    title,
    content,
    tags: cleanTags(tags),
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
  if (tags !== undefined) post.tags = cleanTags(tags);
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
  const result = await toggleLike(Post, req.params.id, req.user.id);
  if (!result) return res.status(404).json({ message: 'Post not found' });
  res.json({ likes: result.likes, liked: result.liked });
});

router.post('/:id/comments', auth, async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });
  const text = String(req.body.text || '').trim();
  if (!text) return res.status(400).json({ message: 'Comment cannot be empty' });

  post.comments.push({ authorId: req.user.id, authorName: req.user.username, text });
  await post.save();
  const [result] = await withAuthors([post]);
  res.status(201).json(result.comments.at(-1));
});

module.exports = router;
