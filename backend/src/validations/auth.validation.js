const { z } = require('zod');

const registerSchema = {
  body: z.object({
    email: z
      .string({ required_error: 'Email is required' })
      .trim()
      .email('Invalid email address'),
    password: z
      .string({ required_error: 'Password is required' })
      .min(6, 'Password must be at least 6 characters long'),
    fullName: z
      .string({ required_error: 'Full name is required' })
      .trim()
      .min(2, 'Full name must be at least 2 characters long'),
    role: z
      .enum(['INTERN', 'MENTOR', 'ADMIN', 'REVIEWER'], {
        errorMap: () => ({ message: 'Role must be one of: INTERN, MENTOR, ADMIN, REVIEWER' }),
      })
      .optional(),
    track: z
      .enum(['UI_UX', 'FRONTEND', 'BACKEND'], {
        errorMap: () => ({ message: 'Track must be one of: UI_UX, FRONTEND, BACKEND' }),
      })
      .nullable()
      .optional(),
    cohort: z.string().trim().nullable().optional(),
  }),
};

const loginSchema = {
  body: z.object({
    email: z
      .string({ required_error: 'Email is required' })
      .trim()
      .email('Invalid email address'),
    password: z
      .string({ required_error: 'Password is required' })
      .min(1, 'Password is required'),
  }),
};

const refreshSchema = {
  body: z.object({
    refreshToken: z
      .string({ required_error: 'Refresh token is required' })
      .min(1, 'Refresh token is required'),
  }),
};

const logoutSchema = {
  body: z.object({
    refreshToken: z.string().optional(),
  }),
};

const forgotPasswordSchema = {
  body: z.object({
    email: z
      .string({ required_error: 'Email is required' })
      .trim()
      .email('Invalid email address'),
  }),
};

const resetPasswordSchema = {
  body: z.object({
    newPassword: z
      .string({ required_error: 'New password is required' })
      .min(6, 'New password must be at least 6 characters long'),
    token: z.string().optional(),
    email: z.string().trim().email('Invalid email address').optional(),
  }),
};

const verifyEmailSchema = {
  body: z.object({
    token: z.string().optional(),
    email: z.string().trim().email('Invalid email address').optional(),
  }),
};

const changePasswordSchema = {
  body: z.object({
    currentPassword: z
      .string({ required_error: 'Current password is required' })
      .min(1, 'Current password is required'),
    newPassword: z
      .string({ required_error: 'New password is required' })
      .min(6, 'New password must be at least 6 characters long'),
  }),
};

const googleAuthSchema = {
  body: z
    .object({
      idToken: z.string().optional(),
      email: z.string().trim().email('Invalid email address').optional(),
      googleId: z.string().optional(),
      fullName: z.string().trim().optional(),
      avatarUrl: z.string().url('Invalid avatar URL').optional().nullable().or(z.literal('')),
    })
    .refine((data) => data.idToken || (data.email && data.googleId), {
      message: 'Either idToken or email and googleId must be provided',
    }),
};

module.exports = {
  registerSchema,
  loginSchema,
  refreshSchema,
  logoutSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  changePasswordSchema,
  googleAuthSchema,
};
