const mongoose = require('mongoose');

const chatSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  tailor: { type: mongoose.Schema.Types.ObjectId, ref: 'TailorProfile', required: true },
  aiEnabled: { type: Boolean, default: true },
  messages: [{
    from: { type: String, enum: ['customer', 'tailor'] },
    text: String,
    image: String,
    time: String,
    isAi: Boolean,
    system: Boolean,
    requiresAction: String
  }]
}, { timestamps: true });

chatSchema.index({ customer: 1, tailor: 1 }, { unique: true });
chatSchema.index({ tailor: 1, updatedAt: -1 });

module.exports = mongoose.model('Chat', chatSchema);
