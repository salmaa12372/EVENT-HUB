const User = require('../models/User');
const Event = require('../models/Event');
const Reservation = require('../models/Reservation');
const asyncHandler = require('../utils/asyncHandler');

const ROLES = ['customer', 'organizer', 'staff', 'admin'];

exports.list = asyncHandler(async (req, res) => res.json(await User.find().sort({ createdAt: -1 })));

exports.stats = asyncHandler(async (req, res) => {
  const [users, organizers, pending, events, activeTickets, usedTickets] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'organizer' }),
    User.countDocuments({ role: 'organizer', approved: false }),
    Event.countDocuments(),
    Reservation.countDocuments({ status: 'active' }),
    Reservation.countDocuments({ status: 'used' }),
  ]);
  res.json({ users, organizers, pendingOrganizers: pending, events, activeTickets, usedTickets });
});

exports.approve = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, { approved: true }, { new: true });
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json(user);
});

exports.setRole = asyncHandler(async (req, res) => {
  if (!ROLES.includes(req.body.role)) return res.status(400).json({ message: `role must be one of ${ROLES.join(', ')}` });
  if (String(req.params.id) === String(req.user._id))
    return res.status(400).json({ message: 'You cannot change your own role' });
  // An admin choosing a role is an explicit approval.
  const user = await User.findByIdAndUpdate(req.params.id, { role: req.body.role, approved: true }, { new: true });
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json(user);
});

exports.remove = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  if (String(user._id) === String(req.user._id)) return res.status(400).json({ message: 'You cannot delete yourself' });
  if (user.role === 'admin') return res.status(400).json({ message: 'Change this admin to another role before deleting' });

  // 1) Give back the seats held by this user's reservations (keeps reservedCount accurate).
  const held = await Reservation.aggregate([
    { $match: { user: user._id, holdsSeat: true } },
    { $group: { _id: '$event', n: { $sum: 1 } } },
  ]);
  if (held.length) {
    await Event.bulkWrite(held.map((h) => ({
      updateOne: { filter: { _id: h._id }, update: { $inc: { reservedCount: -h.n } } },
    })));
  }
  await Reservation.deleteMany({ user: user._id });

  // 2) An organizer's events (and their reservations) go with the account.
  const events = await Event.find({ organizer: user._id }).select('_id');
  if (events.length) {
    await Reservation.deleteMany({ event: { $in: events.map((e) => e._id) } });
    await Event.deleteMany({ organizer: user._id });
  }
  await user.deleteOne();
  res.json({ message: 'User deleted' });
});
