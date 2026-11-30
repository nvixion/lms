const express = require('express');
const router = express.Router();
const {
  getMyPdp,
  createPdp,
  updatePdp,
} = require('../controllers/pdp.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const {
  createPdpSchema,
  updatePdpSchema,
  pdpIdParamSchema,
} = require('../validations/pdp.validation');

router.use(authenticate);

router.get('/me', getMyPdp);
router.post('/', validate(createPdpSchema), createPdp);
router.patch('/:id', validate(updatePdpSchema), updatePdp);

module.exports = router;
