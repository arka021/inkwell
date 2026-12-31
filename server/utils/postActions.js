const mongoose = require('mongoose');
const { auth } = require('../middleware/auth');
const { withAuthors } = require('./authors');
const { toggleLike } = require('./likes');
const { addNotification, removeNotifications } = require('./notifications');

// Adds the like and comment routes shared by stories and feed posts.
// visible: extra filter for posts that may be liked and commented on.
function addPostActions(router, Model, postKind, visible = {}) {
  router.post('/:id/like', auth, async (req, res) => {
    const result = await toggleLike(Model, { _id: req.params.id, ...visible }, req.user.id);
    if (!result) return res.status(404).json({ message: 'Post not found' });

    const { likes, liked, authorId } = result;
    const like = { userId: authorId, actorId: req.user.id, type: 'like', postKind, postId: req.params.id };
    if (liked) await addNotification(req.app.get('io'), like);
    else await removeNotifications(like);
    res.json({ likes, liked });
  });

  router.post('/:id/comments', auth, async (req, res) => {
    const text = String(req.body.text || '').trim();
    if (!text) return res.status(400).json({ message: 'Comment cannot be empty' });
    const post = await Model.findOne({ _id: req.params.id, ...visible });
    if (!post) return res.status(404).json({ message: 'Post not found' });

    post.comments.push({ authorId: req.user.id, authorName: req.user.username, text });
    await post.save();
    const [result] = await withAuthors([post]);
    const comment = result.comments.at(-1);
    await addNotification(req.app.get('io'), {
      userId: post.authorId, actorId: req.user.id, type: 'comment', postKind, postId: post._id, commentId: comment._id,
    });
    res.status(201).json(comment);
  });

  // You can delete your own comment, and any comment under your own post
  router.delete('/:id/comments/:commentId', auth, async (req, res) => {
    const { id, commentId } = req.params;
    const post = mongoose.isValidObjectId(commentId) && (await Model.findById(id));
    const comment = post && post.comments.id(commentId);
    if (!comment) return res.status(404).json({ message: 'Comment not found' });
    if (comment.authorId !== req.user.id && post.authorId !== req.user.id) {
      return res.status(403).json({ message: 'You cannot delete this comment' });
    }
    await Model.updateOne({ _id: id }, { $pull: { comments: { _id: commentId } } }, { timestamps: false });
    await removeNotifications({ commentId });
    res.json({ message: 'Comment deleted' });
  });
}

module.exports = { addPostActions };
