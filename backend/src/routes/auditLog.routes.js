const express = require('express');
const router = express.Router();
const { listAuditLogs } = require('../controllers/auditLog.controller');
const { authenticate, authorizeRoles, requirePermission } = require('../middleware/auth.middleware');
const { PERMISSIONS } = require('../config/permissions');

router.use(authenticate);
router.get('/', authorizeRoles('ADMIN'), listAuditLogs);

module.exports = router;
