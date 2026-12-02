const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const chatConversationSchema = new Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
      index: true,
    },
    visitorId: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    fitnessLevel: {
      type: String,
      default: 'Intermediate',
      trim: true,
    },
    goal: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('ChatConversation', chatConversationSchema);
