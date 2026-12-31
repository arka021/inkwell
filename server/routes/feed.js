const express = require('express');
const FeedPost = require('../models/FeedPost');
const { auth, optionalAuth } = require('../middleware/auth');
const objectId = require('../middleware/objectId');
const upload = require('../middleware/upload');
const { getFollowingIds } = require('../config/mysql');
const { withAuthors } = require('../utils/authors');
const { removeNotifications } = require('../utils/notifications');
const { addPostActions } = require('../utils/postActions');
const { saveUpload, removeUpload } = require('../utils/storage');

const router = express.Router();
const PAGE_SIZE = 10;

router.param('id', objectId);

// Newest first. ?author=<id> shows one person's posts; ?following=1 shows people you follow and yourself.
router.get('/', optionalAuth, async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const filter = {};
  const author = parseInt(req.query.author, 10);
  if (author) {
    filter.authorId = author;
  } else if (req.query.following) {
    if (!req.user) return res.status(401).json({ message: 'Please log in' });
    filter.authorId = { $in: [req.user.id, ...(await getFollowingIds(req.user.id))] };
  }

  const [posts, total] = await Promise.all([
    FeedPost.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE),
    FeedPost.countDocuments(filter),
  ]);
  res.json({ posts: await withAuthors(posts), total, pages: Math.ceil(total / PAGE_SIZE) });
});

router.get('/:id', async (req, res) => {
  const post = await FeedPost.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });
  const [result] = await withAuthors([post]);
  res.json(result);
});

// Create a post: multipart form with "text" and/or an "image" file
router.post('/', auth, upload.single('image'), async (req, res) => {
  const text = String(req.body.text || '').trim();
  if (!text && !req.file) {
    return res.status(400).json({ message: 'Write something or add a photo' });
  }
  const imageUrl = await saveUpload(req.file);
  let post;
  try {
    post = await FeedPost.create({ authorId: req.user.id, authorName: req.user.username, text, imageUrl });
  } catch (err) {
    await removeUpload(imageUrl); // do not leave an orphaned photo behind
    throw err;
  }
  const [result] = await withAuthors([post]);
  res.status(201).json(result);
});

// Change the text of your own post
router.patch('/:id', auth, async (req, res) => {
  const post = await FeedPost.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });
  if (post.authorId !== req.user.id) {
    return res.status(403).json({ message: 'You can only edit your own posts' });
  }
  const text = String(req.body.text ?? '').trim();
  if (!text && !post.imageUrl) return res.status(400).json({ message: 'Write something first' });
  if (text !== post.text) {
    post.text = text;
    post.editedAt = new Date();
    await post.save();
  }
  const [result] = await withAuthors([post]);
  res.json(result);
});

router.delete('/:id', auth, async (req, res) => {
  const post = await FeedPost.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });
  if (post.authorId !== req.user.id) {
    return res.status(403).json({ message: 'You can only delete your own posts' });
  }
  await post.deleteOne();
  await Promise.all([removeUpload(post.imageUrl), removeNotifications({ postId: post._id })]);
  res.json({ message: 'Post deleted' });
});

addPostActions(router, FeedPost, 'feed');

module.exports = router;
