const router = require('express').Router();
const c = require('../controllers/paymentController');


router.post('/intent', c.createIntent);
router.post('/cash', c.markPaid);
router.get('/:id', c.getPayment);
router.post('/:id/submit', c.submitReference);
router.post('/:id/confirm', c.confirmPayment);
router.post('/:id/dispute', c.disputePayment);
router.post('/:id/resolve', c.resolveDispute);
router.post('/:id/resubmit', c.resubmit);
router.post('/:id/cancel', c.cancelPayment);

module.exports = router;
