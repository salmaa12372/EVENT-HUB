const router = require('express').Router();
const c = require('../controllers/eventController');
const { protect, authorize, approvedOnly } = require('../middleware/auth');

const manage = [protect, authorize('organizer', 'admin'), approvedOnly];

router.get('/', c.list);
router.get('/organizer/mine', ...manage, c.mine);   // must stay before '/:id'
router.get('/:id', c.getOne);
router.post('/', ...manage, c.create);
router.put('/:id', ...manage, c.update);
router.delete('/:id', ...manage, c.remove);
router.get('/:id/attendees', ...manage, c.attendees);
router.get('/:id/stats', ...manage, c.stats);
module.exports = router;
