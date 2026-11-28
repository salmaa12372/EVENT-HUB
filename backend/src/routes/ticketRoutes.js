const router = require('express').Router();
const c = require('../controllers/ticketController');
const { protect, authorize } = require('../middleware/auth');

router.post('/validate', protect, authorize('staff', 'admin'), c.validate);
module.exports = router;
