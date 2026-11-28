require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const User = require('./models/User');

const app = express();
app.set('trust proxy', 'loopback, linklocal, uniquelocal'); // behind nginx / ALB
app.use(helmet());
app.use(cors());
app.use(express.json());

const limiter = (limit, windowMs) => rateLimit({
  windowMs, limit, standardHeaders: true, legacyHeaders: false,
  message: { message: 'Too many requests, please try again later' },
});
app.use('/api/auth/login', limiter(20, 15 * 60 * 1000));
app.use('/api/auth/register', limiter(20, 15 * 60 * 1000));
app.use('/api', limiter(300, 60 * 1000));

app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date() }));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/events', require('./routes/eventRoutes'));
app.use('/api/reservations', require('./routes/reservationRoutes'));
app.use('/api/tickets', require('./routes/ticketRoutes'));
app.use('/api/users', require('./routes/userRoutes'));

app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  const bad = err.name === 'CastError' || err.name === 'ValidationError';
  res.status(bad ? 400 : 500).json({ message: bad ? 'Invalid data or id' : 'Server error' });
});

async function seedAdmin() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return;
  if (await User.findOne({ email: ADMIN_EMAIL.toLowerCase() })) return;
  await User.create({ name: 'Admin', email: ADMIN_EMAIL, password: await bcrypt.hash(ADMIN_PASSWORD, 10), role: 'admin' });
  console.log('Admin user created:', ADMIN_EMAIL);
}

(async () => {
  const secret = process.env.JWT_SECRET || '';
  if (secret.length < 24 || /change|your-|secret-here/i.test(secret)) {
    console.error('JWT_SECRET is missing, too short (<24) or still a placeholder. Generate one with:\n  node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"');
    process.exit(1);
  }
  await connectDB();
  await seedAdmin();
  await require('./seed/seedEvents')();
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`EventHub API listening on ${port}`));
})();
