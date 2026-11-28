const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    category: { type: String, default: 'general', trim: true },
    location: { type: String, required: true, trim: true },
    city: { type: String, default: '', trim: true },
    interested: { type: Number, default: 0 }, // "people interested" counter shown in the UI
    date: { type: Date, required: true },
    capacity: { type: Number, required: true, min: 1 },
    reservedCount: { type: Number, default: 0, min: 0 },
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

eventSchema.index({ date: 1 });
eventSchema.index({ category: 1, city: 1 });

module.exports = mongoose.model('Event', eventSchema);
