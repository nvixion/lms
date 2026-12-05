const express = require('express');
const router = express.Router();
const {
  register,
  login,
  refresh,
  logout,
  forgotPassword,
  resetPassword,
  verifyEmail,
  changePassword,
  googleAuth,
} = require('../controllers/auth.controller');
const { getMe } = require('../controllers/user.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const {
  registerSchema,
  loginSchema,
  refreshSchema,
  logoutSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  changePasswordSchema,
  googleAuthSchema,
} = require('../validations/auth.validation');

// Helper middleware to attach req.user if Bearer token is provided
const optionalAuthenticate = (req, res, next) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    return authenticate(req, res, next);
  }
  next();
};

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.get('/me', authenticate, getMe);
router.post('/google', validate(googleAuthSchema), googleAuth);
router.post('/refresh', validate(refreshSchema), refresh);
router.post('/logout', optionalAuthenticate, validate(logoutSchema), logout);
router.post('/forgot-password', validate(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', optionalAuthenticate, validate(resetPasswordSchema), resetPassword);
router.post('/verify-email', optionalAuthenticate, validate(verifyEmailSchema), verifyEmail);
router.post('/change-password', authenticate, validate(changePasswordSchema), changePassword);

module.exports = router;
