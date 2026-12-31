const express = require('express');
const Post = require('../models/Post');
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

// List published stories with optional search, tag filter and pagination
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

  const [posts, total] = await Promise.all([
    Post.find(filter)
      .select('-html')
      .sort({ publishedAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE),
    Post.countDocuments(filter),
  ]);
  res.json({ posts: await withAuthors(posts), total, pages: Math.ceil(total / PAGE_SIZE) });
});

// My unpublished stories
router.get('/drafts', auth, async (req, res) => {
  const drafts = await Post.find({ authorId: req.user.id, status: 'draft' })
    .select('title content updatedAt')
    .sort({ updatedAt: -1 });
  res.json(drafts);
});

router.get('/:id', optionalAuth, async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post || (post.status === 'draft' && post.authorId !== req.user?.id)) {
    return res.status(404).json({ message: 'Post not found' });
  }
  const [result] = await withAuthors([post]);
  res.json(result);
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
  await Promise.all([removeUpload(post.coverUrl), removeNotifications({ postId: post._id })]);
  res.json({ message: 'Post deleted' });
});

addPostActions(router, Post, 'story', { status: 'published' });

module.exports = router;
