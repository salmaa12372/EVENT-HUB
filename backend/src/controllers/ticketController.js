const Reservation = require('../models/Reservation');
const asyncHandler = require('../utils/asyncHandler');

exports.validate = asyncHandler(async (req, res) => {
  const { ticketCode } = req.body;
  if (!ticketCode) return res.status(400).json({ message: 'ticketCode is required' });

  // Atomic: only one request can switch active -> used.
  const ticket = await Reservation.findOneAndUpdate(
    { ticketCode, status: 'active' },
    { status: 'used', usedAt: new Date(), usedBy: req.user._id },
    { new: true }
  ).populate('event', 'title').populate('user', 'name');

  if (ticket) {
    return res.json({ valid: true, message: 'Ticket valid. Entry granted.',
      event: ticket.event.title, holder: ticket.user.name });
  }
  const existing = await Reservation.findOne({ ticketCode });
  if (!existing) return res.status(404).json({ valid: false, message: 'Unknown ticket' });
  if (existing.status === 'used')
    return res.status(409).json({ valid: false, message: 'Ticket already used', usedAt: existing.usedAt });
  return res.status(410).json({ valid: false, message: 'Ticket was cancelled' });
});
