const crypto = require('crypto');
const Event = require('../models/Event');
const Reservation = require('../models/Reservation');
const asyncHandler = require('../utils/asyncHandler');
const { ticketQr } = require('../services/qrService');

exports.create = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.body.eventId);
  if (!event) return res.status(404).json({ message: 'Event not found' });
  if (event.date < new Date()) return res.status(400).json({ message: 'This event has already happened' });

  // 1) Create reservation: the unique partial index rejects duplicates atomically.
  let reservation;
  try {
    reservation = await Reservation.create({
      user: req.user._id, event: event._id, ticketCode: crypto.randomUUID(),
    });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'You already have a ticket for this event' });
    throw err;
  }

  // 2) Take a seat atomically: increments only if capacity is not reached.
  const updated = await Event.findOneAndUpdate(
    { _id: event._id, $expr: { $lt: ['$reservedCount', '$capacity'] } },
    { $inc: { reservedCount: 1 } }
  );
  if (!updated) {
    await reservation.deleteOne();
    return res.status(409).json({ message: 'Event is full' });
  }

  res.status(201).json({
    id: reservation._id, ticketCode: reservation.ticketCode, status: reservation.status,
    qr: await ticketQr(reservation.ticketCode),
  });
});

exports.mine = asyncHandler(async (req, res) => {
  const list = await Reservation.find({ user: req.user._id })
    .sort({ createdAt: -1 }).populate('event', 'title date location');
  const out = await Promise.all(list.map(async (r) => ({
    id: r._id, status: r.status, ticketCode: r.ticketCode, event: r.event,
    qr: r.status === 'cancelled' ? null : await ticketQr(r.ticketCode),
  })));
  res.json(out);
});

exports.cancel = asyncHandler(async (req, res) => {
  const r = await Reservation.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id, status: 'active' },
    { status: 'cancelled', holdsSeat: false }
  );
  if (!r) return res.status(404).json({ message: 'Active reservation not found (used tickets cannot be cancelled)' });
  await Event.updateOne({ _id: r.event }, { $inc: { reservedCount: -1 } });
  res.json({ message: 'Reservation cancelled' });
});
