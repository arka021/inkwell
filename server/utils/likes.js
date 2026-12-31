// Toggles a like atomically, so simultaneous clicks cannot lose or duplicate likes.
// Returns { likes, liked }, or null when the post does not exist.
async function toggleLike(Model, postId, userId) {
  const options = { returnDocument: 'after', timestamps: false };
  const unliked = await Model.findOneAndUpdate({ _id: postId, likes: userId }, { $pull: { likes: userId } }, options);
  if (unliked) return { likes: unliked.likes, liked: false };

  const post = await Model.findByIdAndUpdate(postId, { $addToSet: { likes: userId } }, options);
  return post && { likes: post.likes, liked: true };
}

module.exports = { toggleLike };
