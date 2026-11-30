const express = require('express');
const router = express.Router();
const {
  getMyCompetencies,
  getUserCompetencies,
  createCompetency,
} = require('../controllers/competency.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const {
  createCompetencySchema,
  getUserCompetenciesSchema,
} = require('../validations/competency.validation');

router.use(authenticate);

router.get('/me', getMyCompetencies);
router.get(
  '/user/:userId',
  authorizeRoles('ADMIN', 'MENTOR'),
  validate(getUserCompetenciesSchema),
  getUserCompetencies
);
router.post(
  '/',
  authorizeRoles('ADMIN', 'MENTOR'),
  validate(createCompetencySchema),
  createCompetency
);

module.exports = router;
