const express = require('express');
const router = express.Router();
const { getCohortReports } = require('../controllers/report.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');

router.use(authenticate);
router.get('/cohorts', authorizeRoles('ADMIN', 'MENTOR', 'REVIEWER'), getCohortReports);

module.exports = router;
