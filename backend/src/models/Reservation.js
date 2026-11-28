const mongoose = require('mongoose');

const reservationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    ticketCode: { type: String, required: true, unique: true },
    status: { type: String, enum: ['active', 'used', 'cancelled'], default: 'active' },
    holdsSeat: { type: Boolean, default: true }, // false once cancelled
    usedAt: Date,
    usedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// One seat-holding reservation per user per event (blocks duplicates, even under race conditions)
reservationSchema.index(
  { user: 1, event: 1 },
  { unique: true, partialFilterExpression: { holdsSeat: true } }
);

reservationSchema.index({ event: 1, status: 1 });
reservationSchema.index({ user: 1 });

module.exports = mongoose.model('Reservation', reservationSchema);
