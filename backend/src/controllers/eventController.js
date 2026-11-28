const Event = require('../models/Event');
const Reservation = require('../models/Reservation');
const asyncHandler = require('../utils/asyncHandler');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const canManage = (user, event) =>
  user.role === 'admin' || String(event.organizer) === String(user._id);

exports.list = asyncHandler(async (req, res) => {
  const { q, category, location, city } = req.query;
  const filter = {};
  if (q) filter.$or = [
    { title: new RegExp(escapeRegex(q), 'i') },
    { description: new RegExp(escapeRegex(q), 'i') },
  ];
  if (category) filter.category = new RegExp(`^${escapeRegex(category)}$`, 'i');
  if (city) filter.city = new RegExp(`^${escapeRegex(city)}$`, 'i');
  if (location) filter.location = new RegExp(escapeRegex(location), 'i');
  const events = await Event.find(filter).sort({ date: 1 }).populate('organizer', 'name');
  res.json(events);
});

exports.getOne = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id).populate('organizer', 'name');
  if (!event) return res.status(404).json({ message: 'Event not found' });
  res.json(event);
});

exports.mine = asyncHandler(async (req, res) => {
  res.json(await Event.find({ organizer: req.user._id }).sort({ date: 1 }));
});

exports.create = asyncHandler(async (req, res) => {
  const { title, description, category, location, city, date, capacity } = req.body;
  if (!title || !location || !date || !capacity)
    return res.status(400).json({ message: 'title, location, date and capacity are required' });
  const when = new Date(date);
  const cap = Number(capacity);
  if (isNaN(when) || when <= new Date()) return res.status(400).json({ message: 'Event date must be a valid future date' });
  if (!Number.isInteger(cap) || cap < 1 || cap > 100000) return res.status(400).json({ message: 'capacity must be an integer between 1 and 100000' });
  const event = await Event.create({
    title, description, category, location, city, date: when, capacity: cap,
    organizer: req.user._id,
  });
  res.status(201).json(event);
});

exports.update = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ message: 'Event not found' });
  if (!canManage(req.user, event)) return res.status(403).json({ message: 'Not your event' });
  if (req.body.date !== undefined && (isNaN(new Date(req.body.date)) || new Date(req.body.date) <= new Date()))
    return res.status(400).json({ message: 'Event date must be a valid future date' });
  for (const f of ['title', 'description', 'category', 'location', 'city', 'date', 'capacity']) {
    if (req.body[f] !== undefined) event[f] = req.body[f];
  }
  if (event.capacity < event.reservedCount)
    return res.status(400).json({ message: 'Capacity cannot be lower than reserved seats' });
  await event.save();
  res.json(event);
});

exports.remove = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ message: 'Event not found' });
  if (!canManage(req.user, event)) return res.status(403).json({ message: 'Not your event' });
  await Reservation.deleteMany({ event: event._id });
  await event.deleteOne();
  res.json({ message: 'Event deleted' });
});

exports.attendees = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ message: 'Event not found' });
  if (!canManage(req.user, event)) return res.status(403).json({ message: 'Not your event' });
  const list = await Reservation.find({ event: event._id, status: { $ne: 'cancelled' } })
    .populate('user', 'name email');
  res.json(list.map((r) => ({
    reservationId: r._id, name: r.user.name, email: r.user.email,
    status: r.status, ticketCode: r.ticketCode, usedAt: r.usedAt,
  })));
});

exports.stats = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ message: 'Event not found' });
  if (!canManage(req.user, event)) return res.status(403).json({ message: 'Not your event' });
  const counts = await Reservation.aggregate([
    { $match: { event: event._id } },
    { $group: { _id: '$status', n: { $sum: 1 } } },
  ]);
  const by = Object.fromEntries(counts.map((c) => [c._id, c.n]));
  res.json({
    capacity: event.capacity,
    reserved: event.reservedCount,
    available: event.capacity - event.reservedCount,
    active: by.active || 0,
    used: by.used || 0,
    cancelled: by.cancelled || 0,
  });
});
