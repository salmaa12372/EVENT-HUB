const router = require('express').Router();
const c = require('../controllers/reservationController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.post('/', c.create);
router.get('/mine', c.mine);
router.delete('/:id', c.cancel);
module.exports = router;
