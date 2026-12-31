const express = require('express');
const Post = require('../models/Post');
const { pool } = require('../config/mysql');
const { auth, optionalAuth } = require('../middleware/auth');
const objectId = require('../middleware/objectId');
const upload = require('../middleware/upload');
const { withAuthors } = require('../utils/authors');
const { cleanHtml, htmlToText } = require('../utils/html');
const { removeNotifications } = require('../utils/notifications');
const { addPostActions } = require('../utils/postActions');
const { saveUpload, removeUpload } = require('../utils/storage');
const { cleanTags, escapeRegex } = require('../utils/validate');

const router = express.Router();
const PAGE_SIZE = 6;

router.param('id', objectId);

// Loads stories by id and keeps the order of the ids
async function findInOrder(ids) {
  const posts = await Post.find({ _id: { $in: ids }, status: 'published' }).select('-html');
  const byId = new Map(posts.map((p) => [String(p._id), p]));
  return ids.map((id) => byId.get(String(id))).filter(Boolean);
}

// List published stories. Optional: ?search= ?tag= ?author=<user id> ?sort=popular ?page=
router.get('/', async (req, res) => {
  const search = String(req.query.search || '').trim().slice(0, 100);
  const tag = String(req.query.tag || '').trim();
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);

  const filter = { status: 'published' };
  if (search) {
    // Matches parts of words too, so results appear while typing
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: pattern }, { content: pattern }, { tags: pattern }];
  }
  if (tag) filter.tags = tag;
  const author = parseInt(req.query.author, 10);
  if (author) filter.authorId = author;

  const skip = (page - 1) * PAGE_SIZE;
  const findPage = async () => {
    if (req.query.sort !== 'popular') {
      return Post.find(filter).select('-html').sort({ publishedAt: -1 }).skip(skip).limit(PAGE_SIZE);
    }
    const ranked = await Post.aggregate([
      { $match: filter },
      { $project: { publishedAt: 1, likeCount: { $size: { $ifNull: ['$likes', []] } } } },
      { $sort: { likeCount: -1, publishedAt: -1 } },
      { $skip: skip },
      { $limit: PAGE_SIZE },
    ]);
    return findInOrder(ranked.map((p) => p._id));
  };
  const [posts, total] = await Promise.all([findPage(), Post.countDocuments(filter)]);
  res.json({ posts: await withAuthors(posts), total, pages: Math.ceil(total / PAGE_SIZE) });
});

// My unpublished stories
router.get('/drafts', auth, async (req, res) => {
  const drafts = await Post.find({ authorId: req.user.id, status: 'draft' })
    .select('title content updatedAt')
    .sort({ updatedAt: -1 });
  res.json(drafts);
});

// Stories I saved, most recently saved first
router.get('/saved', auth, async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const [rows] = await pool.execute('SELECT post_id FROM saved_stories WHERE user_id = ? ORDER BY created_at DESC', [req.user.id]);
  const ids = rows.map((r) => r.post_id);
  const posts = await findInOrder(ids.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE));
  res.json({ posts: await withAuthors(posts), total: ids.length, pages: Math.ceil(ids.length / PAGE_SIZE) });
});

router.put('/:id/save', auth, async (req, res) => {
  if (!(await Post.exists({ _id: req.params.id, status: 'published' }))) {
    return res.status(404).json({ message: 'Post not found' });
  }
  await pool.execute('INSERT IGNORE INTO saved_stories (user_id, post_id) VALUES (?, ?)', [req.user.id, req.params.id]);
  res.json({ saved: true });
});

router.delete('/:id/save', auth, async (req, res) => {
  await pool.execute('DELETE FROM saved_stories WHERE user_id = ? AND post_id = ?', [req.user.id, req.params.id]);
  res.json({ saved: false });
});

router.get('/:id', optionalAuth, async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post || (post.status === 'draft' && post.authorId !== req.user?.id)) {
    return res.status(404).json({ message: 'Post not found' });
  }
  const [result] = await withAuthors([post]);
  let saved = false;
  if (req.user) {
    const [rows] = await pool.execute('SELECT 1 FROM saved_stories WHERE user_id = ? AND post_id = ?', [req.user.id, req.params.id]);
    saved = rows.length > 0;
  }
  res.json({ ...result, saved });
});

// Copies the submitted fields onto a story. Accepts JSON, or a form with a "cover" image.
function applyFields(post, body) {
  if (body.title !== undefined) post.title = body.title;
  if (typeof body.html === 'string') {
    post.html = cleanHtml(body.html);
    post.content = htmlToText(post.html);
  } else if (body.content !== undefined) {
    post.html = null;
    post.content = body.content;
  }
  if (body.tags !== undefined) post.tags = cleanTags(body.tags);
  // A published story stays published
  if (post.isNew || post.status === 'draft') {
    post.status = body.status === 'draft' ? 'draft' : 'published';
  }
  if (post.status === 'draft' && !String(post.title || '').trim()) post.title = 'Untitled';
  if (post.status === 'published') post.publishedAt ??= new Date();
}

async function saveStory(post, req) {
  applyFields(post, req.body);
  await post.validate();
  const oldCover = post.coverUrl;
  const newCover = await saveUpload(req.file);
  if (newCover) post.coverUrl = newCover;
  else if (req.body.removeCover === 'true') post.coverUrl = null;
  try {
    await post.save();
  } catch (err) {
    await removeUpload(newCover); // do not leave an orphaned image behind
    throw err;
  }
  if (oldCover !== post.coverUrl) await removeUpload(oldCover);
}

router.post('/', auth, upload.single('cover'), async (req, res) => {
  const post = new Post({ authorId: req.user.id, authorName: req.user.username });
  await saveStory(post, req);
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

router.put('/:id', auth, upload.single('cover'), async (req, res) => {
  const post = await findOwnPost(req, res);
  if (!post) return;
  await saveStory(post, req);
  res.json(post);
});

router.delete('/:id', auth, async (req, res) => {
  const post = await findOwnPost(req, res);
  if (!post) return;
  await post.deleteOne();
  await Promise.all([
    removeUpload(post.coverUrl),
    removeNotifications({ postId: post._id }),
    pool.execute('DELETE FROM saved_stories WHERE post_id = ?', [String(post._id)]),
  ]);
  res.json({ message: 'Post deleted' });
});

addPostActions(router, Post, 'story', { status: 'published' });

module.exports = router;
