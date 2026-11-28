const router = require('express').Router();
const c = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('admin'));
router.get('/', c.list);
router.get('/stats', c.stats);            // before '/:id' routes
router.patch('/:id/approve', c.approve);
router.patch('/:id/role', c.setRole);
router.delete('/:id', c.remove);
module.exports = router;
