const bcrypt = require('bcryptjs');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../utils/token');

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role, approved: u.approved });
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const STRONG = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ message: 'Name is required' });
  if (!EMAIL.test(email || '')) return res.status(400).json({ message: 'A valid email is required' });
  if (!STRONG.test(password || ''))
    return res.status(400).json({ message: 'Password must be at least 8 characters with a letter and a digit' });
  if (await User.findOne({ email: email.toLowerCase() }))
    return res.status(409).json({ message: 'Email already registered' });
  // Self-registration: customers are active at once; organizers wait for admin approval.
  const isOrganizer = role === 'organizer';
  const user = await User.create({
    name: name.trim(), email, password: await bcrypt.hash(password, 10),
    role: isOrganizer ? 'organizer' : 'customer', approved: !isOrganizer,
  });
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: (email || '').toLowerCase() }).select('+password');
  if (!user || !(await bcrypt.compare(password || '', user.password)))
    return res.status(401).json({ message: 'Invalid email or password' });
  res.json({ token: signToken(user), user: publicUser(user) });
});

exports.me = (req, res) => res.json({ user: publicUser(req.user) });
