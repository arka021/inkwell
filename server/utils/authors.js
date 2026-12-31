const { getUsersByIds } = require('../config/mysql');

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

module.exports = { withAuthors };
