const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: Number, required: true }, // who receives it
    actorId: { type: Number, required: true }, // who did it
    type: { type: String, enum: ['like', 'comment', 'follow'], required: true },
    postKind: { type: String, enum: ['story', 'feed', null], default: null },
    postId: { type: mongoose.Schema.Types.ObjectId, default: null },
    commentId: { type: mongoose.Schema.Types.ObjectId, default: null },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ postId: 1 });

module.exports = mongoose.model('Notification', notificationSchema);
