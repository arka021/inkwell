// Toggles a like atomically, so simultaneous clicks cannot lose or duplicate likes.
// Returns { likes, liked, authorId }, or null when no post matches the filter.
async function toggleLike(Model, filter, userId) {
  const options = { returnDocument: 'after', timestamps: false };
  const unliked = await Model.findOneAndUpdate({ ...filter, likes: userId }, { $pull: { likes: userId } }, options);
  if (unliked) return { likes: unliked.likes, liked: false, authorId: unliked.authorId };

  const post = await Model.findOneAndUpdate(filter, { $addToSet: { likes: userId } }, options);
  return post && { likes: post.likes, liked: true, authorId: post.authorId };
}

module.exports = { toggleLike };
