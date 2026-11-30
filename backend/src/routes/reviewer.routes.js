const express = require('express');
const router = express.Router();
const { getReviewerOverview } = require('../controllers/reviewer.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');

router.use(authenticate);
router.get('/overview', authorizeRoles('REVIEWER', 'MENTOR', 'ADMIN'), getReviewerOverview);

module.exports = router;
