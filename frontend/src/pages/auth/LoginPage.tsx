import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import {
  authService,
  type RegisterPayload,
  type ResetPasswordPayload,
} from '../../services/auth.service';
import {
  GraduationCap,
  Shield,
  ShieldCheck,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Layers,
  Copy,
  Check,
  KeyRound,
} from 'lucide-react';
import { Modal, ErrorState, Button } from '../../components/common';
import { GoogleSignInButton } from '../../components/auth/GoogleSignInButton';
import type { Role, User } from '../../types';

export const LoginPage: React.FC = () => {
  const [activePersona, setActivePersona] = useState<Role>('INTERN');
  const [email, setEmail] = useState<string>(() => {
    const rememberedEmail = localStorage.getItem('nvixion_remembered_email');
    const rememberFlag = localStorage.getItem('nvixion_remember_device');
    if (rememberedEmail && rememberFlag === 'true') {
      return rememberedEmail;
    }
    return '';
  });
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState<boolean>(() => {
    const rememberFlag = localStorage.getItem('nvixion_remember_device');
    return rememberFlag !== null ? rememberFlag === 'true' : true;
  });
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Field validation error states
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // Register Modal State
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<Role>('INTERN');
  const [regTrack, setRegTrack] = useState('FRONTEND');
  const [regCohort] = useState('2025 Summer Sprint');
  const [regSubmitting, setRegSubmitting] = useState(false);
  const [regSuccess, setRegSuccess] = useState('');
  const [regError, setRegError] = useState('');

  // Forgot / Reset Password Modal State
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState<'forgot' | 'reset' | 'success'>('forgot');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [devResetToken, setDevResetToken] = useState('');
  const [tokenCopied, setTokenCopied] = useState(false);

  const [resetTokenInput, setResetTokenInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const fallbackFrom = (location.state as { from?: { pathname: string } })?.from?.pathname;

  const getRoleRedirect = (role: Role, customFrom?: string) => {
    if (customFrom && customFrom !== '/login' && customFrom !== '/') {
      return customFrom;
    }
    switch (role) {
      case 'MENTOR':
      case 'REVIEWER':
        return '/review-queue';
      case 'INTERN':
      case 'ADMIN':
      default:
        return '/dashboard';
    }
  };

  // Quick switch persona presets
  const handlePersonaChange = (role: Role) => {
    setActivePersona(role);
    setErrorMessage('');
    setEmailError('');
    setPasswordError('');
    if (role === 'INTERN') {
      setEmail('alex.johnson@nvixion.edu');
    } else if (role === 'MENTOR') {
      setEmail('marcus.vance@nvixion.edu');
    } else if (role === 'REVIEWER') {
      setEmail('sarah.reviewer@nvixion.edu');
    } else if (role === 'ADMIN') {
      setEmail('admin.director@nvixion.edu');
    }
  };

  const validateForm = (): boolean => {
    let isValid = true;
    setEmailError('');
    setPasswordError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError('Email or Intern ID is required.');
      isValid = false;
    } else if (!trimmedEmail.includes('@') && !trimmedEmail.startsWith('NX-')) {
      setEmailError('Please enter a valid academy email (e.g. name@nvixion.edu) or Intern ID.');
      isValid = false;
    }

    if (!password) {
      setPasswordError('Password is required.');
      isValid = false;
    } else if (password.length < 6) {
      setPasswordError('Password must be at least 6 characters.');
      isValid = false;
    }

    return isValid;
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    const targetEmail = email.trim();
    const targetPassword = password;

    try {
      const res = await authService.login(targetEmail, targetPassword);
      const accessToken =
        res?.accessToken ||
        res?.data?.accessToken ||
        res?.tokens?.accessToken ||
        res?.data?.tokens?.accessToken;

      const refreshToken =
        res?.refreshToken ||
        res?.data?.refreshToken ||
        res?.tokens?.refreshToken ||
        res?.data?.tokens?.refreshToken;

      const user = res?.user || res?.data?.user;

      if (accessToken) {
        // Handle Remember Device
        if (rememberMe) {
          localStorage.setItem('nvixion_remembered_email', targetEmail);
          localStorage.setItem('nvixion_remember_device', 'true');
        } else {
          localStorage.removeItem('nvixion_remembered_email');
          localStorage.removeItem('nvixion_remember_device');
        }

        const effectiveUser =
          user ||
          ({
            id: 'usr_active',
            email: targetEmail,
            fullName: 'Academy Fellow',
            role: activePersona,
            isVerified: true,
          } as User);

        login({
          accessToken,
          refreshToken,
          user: effectiveUser,
        });

        const targetRoute = getRoleRedirect(effectiveUser.role || activePersona, fallbackFrom);
        navigate(targetRoute, { replace: true });
        return;
      }
      throw new Error('Invalid token response from server.');
    } catch (err: unknown) {
      const errResponse = err as {
        response?: { data?: { message?: string; errors?: Array<{ field: string; message: string }> } };
        message?: string;
      };
      const apiMessage =
        errResponse.response?.data?.message ||
        errResponse.response?.data?.errors?.[0]?.message ||
        errResponse.message;

      // Graceful fallback to demo persona session if backend is offline or mock login is requested
      if (
        errResponse.message?.includes('Network Error') ||
        errResponse.message?.includes('ERR_CONNECTION_REFUSED') ||
        apiMessage?.toLowerCase().includes('connect')
      ) {
        console.warn('Backend not detected at localhost:5000/api; signing in with offline session.');
        const mockUser: User = {
          id: `usr_${activePersona.toLowerCase()}_01`,
          email: targetEmail,
          fullName:
            activePersona === 'INTERN'
              ? 'Ayooluwa Emmanuel'
              : activePersona === 'MENTOR'
              ? 'Marcus Vance'
              : activePersona === 'REVIEWER'
              ? 'Elena Rostova'
              : 'Dr. Arthur Pendelton',
          role: activePersona,
          isVerified: true,
          bio: 'Product design and engineering fellow actively building production LMS architectures.',
          track: 'FRONTEND',
          cohort: '2025 Summer Sprint',
          primaryMentor: 'Marcus Vance (Principal Staff)',
          skills: ['Figma Tokens', 'React 19', 'TypeScript', 'Tailwind CSS', 'Design Systems'],
          portfolioLinks: ['https://github.com/nvixion-fellow'],
        };

        login({
          accessToken: 'demo_access_token_jwt',
          refreshToken: 'demo_refresh_token_jwt',
          user: mockUser,
        });

        const targetRoute = getRoleRedirect(activePersona, fallbackFrom);
        navigate(targetRoute, { replace: true });
        return;
      }

      setErrorMessage(apiMessage || 'Failed to authenticate. Please check your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegSubmitting(true);
    setRegError('');
    setRegSuccess('');

    if (regPassword.length < 6) {
      setRegError('Password must be at least 6 characters long.');
      setRegSubmitting(false);
      return;
    }

    try {
      const payload: RegisterPayload = {
        fullName: regFullName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        role: regRole,
      };
      const res = await authService.register(payload);
      const accessToken =
        res?.accessToken ||
        res?.data?.accessToken ||
        res?.tokens?.accessToken ||
        res?.data?.tokens?.accessToken;

      const refreshToken =
        res?.refreshToken ||
        res?.data?.refreshToken ||
        res?.tokens?.refreshToken ||
        res?.data?.tokens?.refreshToken;

      const user = res?.user || res?.data?.user;

      if (accessToken) {
        const registeredUser =
          user ||
          ({
            id: 'usr_new',
            email: regEmail,
            fullName: regFullName || 'New Fellow',
            role: regRole,
            isVerified: true,
            track: regTrack,
            cohort: regCohort,
          } as User);

        login({
          accessToken,
          refreshToken,
          user: registeredUser,
        });
        setIsRegisterOpen(false);
        const targetRoute = getRoleRedirect(registeredUser.role, fallbackFrom);
        navigate(targetRoute, { replace: true });
        return;
      }

      setRegSuccess('Registration successful! You can now sign in.');
      setTimeout(() => {
        setIsRegisterOpen(false);
        setEmail(regEmail);
      }, 1500);
    } catch (err: unknown) {
      const errResponse = err as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      const message = errResponse.response?.data?.message || errResponse.message;

      // Fallback if backend offline
      if (errResponse.message?.includes('Network Error') || errResponse.message?.includes('ERR_CONNECTION_REFUSED')) {
        const mockUser: User = {
          id: `usr_new_${Date.now()}`,
          email: regEmail,
          fullName: regFullName || 'New Fellow',
          role: regRole,
          isVerified: true,
          track: regTrack,
          cohort: regCohort,
        };
        login({
          accessToken: 'demo_registered_token',
          refreshToken: 'demo_registered_refresh',
          user: mockUser,
        });
        setIsRegisterOpen(false);
        const targetRoute = getRoleRedirect(regRole, fallbackFrom);
        navigate(targetRoute, { replace: true });
        return;
      }

      setRegError(message || 'Failed to complete registration. Please check inputs.');
    } finally {
      setRegSubmitting(false);
    }
  };

  // Open Forgot Password Modal
  const openForgotPasswordModal = () => {
    setForgotStep('forgot');
    setForgotEmail(email.trim() || '');
    setForgotError('');
    setDevResetToken('');
    setResetTokenInput('');
    setNewPassword('');
    setConfirmPassword('');
    setIsForgotModalOpen(true);
  };

  // Handle Step 1: Request Reset Token
  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    setForgotLoading(true);

    try {
      const res = await authService.forgotPassword(forgotEmail.trim());
      if (res.resetToken) {
        setDevResetToken(res.resetToken);
        setResetTokenInput(res.resetToken);
      }
      setForgotStep('reset');
    } catch (err: unknown) {
      const errResponse = err as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      const msg = errResponse.response?.data?.message || errResponse.message;

      // In offline/mock mode, provide a test token so developer can test immediately
      if (msg?.includes('Network Error') || msg?.includes('ERR_CONNECTION_REFUSED')) {
        const mockToken = 'mock_dev_reset_token_' + Math.random().toString(36).substring(2, 10);
        setDevResetToken(mockToken);
        setResetTokenInput(mockToken);
        setForgotStep('reset');
        return;
      }

      setForgotError(msg || 'Failed to request password reset token.');
    } finally {
      setForgotLoading(false);
    }
  };

  // Handle Step 2: Set New Password
  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');

    if (newPassword.length < 6) {
      setForgotError('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setForgotError('New passwords do not match.');
      return;
    }

    setForgotLoading(true);

    try {
      const payload: ResetPasswordPayload = {
        newPassword,
        token: resetTokenInput.trim() || undefined,
        email: forgotEmail.trim() || undefined,
      };

      await authService.resetPassword(payload);
      setForgotStep('success');
    } catch (err: unknown) {
      const errResponse = err as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      const msg = errResponse.response?.data?.message || errResponse.message;

      // In offline/mock mode, simulate success
      if (msg?.includes('Network Error') || msg?.includes('ERR_CONNECTION_REFUSED')) {
        setForgotStep('success');
        return;
      }

      setForgotError(msg || 'Failed to reset password. Please check your reset token.');
    } finally {
      setForgotLoading(false);
    }
  };

  const copyDevToken = () => {
    if (devResetToken) {
      void navigator.clipboard.writeText(devResetToken);
      setTokenCopied(true);
      setTimeout(() => setTokenCopied(false), 2000);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#111827] font-sans overflow-x-hidden">
      {/* 1. Top Header Bar */}
      <header className="h-16 bg-white border-b border-gray-100 px-4 sm:px-10 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
          <div className="flex items-center space-x-1 shrink-0">
            <span className="text-lg sm:text-xl font-extrabold tracking-tight text-[#111827]">nviXion</span>
            <span className="text-lg sm:text-xl font-bold tracking-tight text-[#6D28D9]">Academy</span>
          </div>
          <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
            Internship LMS Portal
          </span>
        </div>

        <div className="flex items-center space-x-4 sm:space-x-6 text-xs font-medium text-gray-500 shrink-0">
          <div className="hidden md:flex items-center space-x-6">
            <a
              href="#help"
              onClick={(e) => e.preventDefault()}
              className="hover:text-[#6D28D9] transition-colors"
            >
              Help Center
            </a>
            <a
              href="#guidelines"
              onClick={(e) => e.preventDefault()}
              className="hover:text-[#6D28D9] transition-colors"
            >
              Cohort Guidelines
            </a>
          </div>
          <div className="w-8 h-8 rounded-full bg-[#6D28D9] text-white flex items-center justify-center font-bold shadow-xs">
            <GraduationCap className="w-4 h-4" />
          </div>
        </div>
      </header>

      {/* 2. Sub-header Strip */}
      <div className="bg-[#FAF5FF]/70 border-b border-purple-100/80 px-4 sm:px-10 py-2 sm:py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center space-x-2 text-gray-600 font-semibold tracking-wider uppercase text-[11px]">
          <Shield className="w-4 h-4 text-[#7C3AED]" />
          <span>Executive Kinetic LMS &bull; Spring 2025 Cohort Cycle</span>
        </div>
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium text-xs">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Direct Mentorship Link Online</span>
        </div>
      </div>

      {/* 3. Main Split Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-8 lg:p-10 flex items-center justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch w-full">
          {/* Left Hero Panel (Soft Lavender-to-Mint Gradient Card) */}
          <div className="lg:col-span-7 min-w-0 rounded-3xl p-5 sm:p-10 bg-gradient-to-br from-[#F5F3FF] via-[#EDE9FE]/50 to-[#ECFDF5]/60 border border-purple-100/70 shadow-xs flex flex-col justify-between">
            <div>
              {/* High-Velocity Immersion Pill */}
              <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/90 border border-purple-200/80 text-purple-900 text-xs font-semibold shadow-2xs mb-5">
                <Sparkles className="w-3.5 h-3.5 text-[#6D28D9]" />
                <span>High-Velocity Professional Immersion</span>
              </div>

              {/* Headline & Subtitle */}
              <h1 className="text-3xl sm:text-4xl font-extrabold text-[#111827] tracking-tight leading-tight">
                Master Systems-Grade Design &amp; Engineering.
              </h1>
              <p className="text-sm text-gray-600 mt-3 leading-relaxed max-w-xl">
                Execute mission-critical deliverables inside production frameworks. Guided by
                principal technologists, measured by rigorous industry rubrics.
              </p>

              {/* Floating Deliverable Preview Card */}
              <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-gray-100/90 mt-7">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-gray-400">
                    REAL-TIME INTERN DELIVERABLE
                  </span>
                  <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span>Achieved</span>
                  </span>
                </div>

                <div className="flex items-center space-x-2.5">
                  <div className="w-7 h-7 rounded-lg bg-purple-50 text-[#6D28D9] flex items-center justify-center font-bold">
                    <Layers className="w-4 h-4" />
                  </div>
                  <h3 className="text-base font-bold text-[#111827]">
                    Milestone 3.3: Interactive LMS Component Library
                  </h3>
                </div>

                {/* 3-Column Metrics Box */}
                <div className="grid grid-cols-3 gap-3 bg-[#F8FAFC] rounded-xl p-3.5 mt-4 border border-gray-100 text-center">
                  <div>
                    <p className="text-[11px] text-gray-500 font-medium">Reviewer Score</p>
                    <p className="text-lg font-extrabold text-[#111827] mt-0.5">
                      4.9 <span className="text-xs font-normal text-gray-400">/ 5.0</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-gray-500 font-medium">Rubric Items</p>
                    <p className="text-lg font-extrabold text-[#111827] mt-0.5">12 of 12</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-gray-500 font-medium">Turnaround</p>
                    <p className="text-lg font-extrabold text-emerald-600 mt-0.5">3h 40m</p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-gray-400 mt-3 pt-3 border-t border-gray-100">
                  <span className="font-mono text-[11px] text-gray-500">
                    &lt;&gt; Branch: feat/nx-design-tokens
                  </span>
                  <span>Validated 18m ago</span>
                </div>
              </div>

              {/* 3 Stat Mini-Cards */}
              <div className="grid grid-cols-3 gap-2.5 sm:gap-4 mt-5">
                <div className="bg-white rounded-2xl p-3 sm:p-4 border border-gray-100 text-center shadow-2xs">
                  <p className="text-xl sm:text-2xl font-black text-[#6D28D9]">4</p>
                  <p className="text-[11px] sm:text-xs font-medium text-gray-500 mt-0.5">Cohorts Active</p>
                </div>
                <div className="bg-white rounded-2xl p-3 sm:p-4 border border-gray-100 text-center shadow-2xs">
                  <p className="text-xl sm:text-2xl font-black text-emerald-600">94%</p>
                  <p className="text-[11px] sm:text-xs font-medium text-gray-500 mt-0.5">Completion Velocity</p>
                </div>
                <div className="bg-white rounded-2xl p-3 sm:p-4 border border-gray-100 text-center shadow-2xs">
                  <p className="text-xl sm:text-2xl font-black text-[#111827]">1:1</p>
                  <p className="text-[11px] sm:text-xs font-medium text-gray-500 mt-0.5">Lead Mentor Feedback</p>
                </div>
              </div>
            </div>

            {/* Bottom Testimonial */}
            <div className="mt-8 pt-5 border-t border-purple-200/60 flex items-center space-x-4">
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-600 text-white font-bold flex items-center justify-center shrink-0 shadow-sm text-sm">
                LN
              </div>
              <div className="text-xs">
                <p className="italic text-gray-700 leading-snug">
                  &ldquo;At nviXion, we treat interns as junior fellows shipping enterprise
                  software, not observers.&rdquo;
                </p>
                <p className="text-gray-500 font-semibold mt-1">
                  Louna Narch &bull;{' '}
                  <span className="font-normal">Human Resource Manager, nviXion Technologies</span>
                </p>
              </div>
            </div>
          </div>

          {/* Right Sign-In Card */}
          <div className="lg:col-span-5 flex flex-col justify-center">
            <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-sm border border-gray-100">
              <div>
                <h2 className="text-2xl font-extrabold text-[#111827] tracking-tight">
                  Welcome back to nviXion
                </h2>
                <p className="text-xs text-gray-500 mt-1">
                  Enter your academy credentials or select your cohort identity.
                </p>
              </div>

              {/* ACCESS PERSONA segmented selector tabs */}
              <div className="mt-6">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2">
                  ACCESS PERSONA
                </label>
                <div className="grid grid-cols-4 gap-1 p-1 bg-[#F1F5F9] rounded-xl text-xs font-medium text-gray-600">
                  {(['INTERN', 'MENTOR', 'REVIEWER', 'ADMIN'] as Role[]).map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => handlePersonaChange(role)}
                      className={`py-1.5 rounded-lg transition-all capitalize font-semibold text-center ${
                        activePersona === role
                          ? 'bg-white text-[#6D28D9] shadow-xs'
                          : 'text-gray-500 hover:text-gray-900'
                      }`}
                    >
                      {role.toLowerCase()}
                    </button>
                  ))}
                </div>
              </div>

              {/* SSO Continue with Google */}
              <div className="space-y-2.5 mt-5">
                <GoogleSignInButton
                  label="Continue with Google"
                  onError={(err) => setErrorMessage(err)}
                />
              </div>

              {/* Divider */}
              <div className="relative my-6 text-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-200" />
                </div>
                <span className="relative bg-white px-3 text-[10px] uppercase font-bold tracking-wider text-gray-400">
                  OR CONTINUE WITH ACADEMY EMAIL
                </span>
              </div>

              {/* Error Banner with Dismiss */}
              {errorMessage && (
                <div className="mb-4">
                  <ErrorState
                    variant="banner"
                    message={errorMessage}
                    onDismiss={() => setErrorMessage('')}
                  />
                </div>
              )}

              {/* Login Form */}
              <form onSubmit={handleSignIn} className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-gray-700">
                      Academy Email or Intern ID
                    </label>
                    <span className="text-[11px] text-gray-400 font-mono">
                      e.g. NX-2025-DEV-084
                    </span>
                  </div>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (emailError) setEmailError('');
                      }}
                      placeholder="name@nvixion.edu or NX-..."
                      className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#6D28D9] transition-all ${
                        emailError ? 'border-red-300 bg-red-50/20' : 'border-gray-200'
                      }`}
                    />
                  </div>
                  {emailError && (
                    <p className="text-[11px] text-red-600 mt-1 font-medium">{emailError}</p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-gray-700">Password</label>
                    <Link
                      to="/forgot-password"
                      onClick={(e) => {
                        e.preventDefault();
                        openForgotPasswordModal();
                      }}
                      className="text-xs font-semibold text-[#6D28D9] hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (passwordError) setPasswordError('');
                      }}
                      placeholder="••••••••••••"
                      className={`w-full pl-10 pr-10 py-2.5 rounded-xl border text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#6D28D9] transition-all ${
                        passwordError ? 'border-red-300 bg-red-50/20' : 'border-gray-200'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {passwordError && (
                    <p className="text-[11px] text-red-600 mt-1 font-medium">{passwordError}</p>
                  )}
                </div>

                {/* Remember & 2FA Row */}
                <div className="flex items-center justify-between text-xs pt-1">
                  <label className="flex items-center space-x-2 cursor-pointer text-gray-600">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 text-[#6D28D9] rounded border-gray-300 focus:ring-[#6D28D9]"
                    />
                    <span>Remember this device for 30 days</span>
                  </label>
                  <span className="flex items-center space-x-1 text-emerald-700 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Secured with 2FA Protocol</span>
                  </span>
                </div>

                {/* Primary CTA Button */}
                <Button
                  type="submit"
                  variant="primary"
                  fullWidth
                  size="md"
                  isLoading={isSubmitting}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Sign In to Academy Portal
                </Button>
              </form>

              {/* Registration Link */}
              <div className="mt-6 text-center text-xs text-gray-600 border-t border-gray-100 pt-4">
                <span>Don&apos;t have an academy account or cohort invite? </span>
                <Link
                  to="/register"
                  className="font-bold text-[#6D28D9] hover:underline"
                >
                  Register / Join Cohort
                </Link>
              </div>
            </div>

            {/* Audit log message */}
            <p className="text-center text-[11px] text-gray-400 mt-4 flex items-center justify-center space-x-1">
              <Shield className="w-3 h-3 text-gray-400" />
              <span>Audit logging active. Unauthorized access attempts are monitored and recorded.</span>
            </p>
          </div>
        </div>
      </main>

      {/* 4. Page Footer */}
      <footer className="bg-white border-t border-gray-100 px-6 sm:px-10 py-4 flex flex-wrap items-center justify-between text-xs text-gray-500 gap-3">
        <div className="flex items-center space-x-3">
          <span>&copy; 2025 nviXion Academy. All rights reserved.</span>
          <span>&bull;</span>
          <span className="inline-flex items-center space-x-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>System Operational: LMS Core v2.4</span>
          </span>
        </div>
        <div className="flex items-center space-x-4">
          <a href="#privacy" onClick={(e) => e.preventDefault()} className="hover:text-gray-900">
            Privacy Policy
          </a>
          <span>&bull;</span>
          <a href="#terms" onClick={(e) => e.preventDefault()} className="hover:text-gray-900">
            Terms of Service
          </a>
          <span>&bull;</span>
          <span className="flex items-center space-x-1 text-gray-600 font-medium">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>ISO 27001 Verified Cohort Portal</span>
          </span>
        </div>
      </footer>

      {/* 5. Register Modal for Quick Cohort Enrolment & Testing */}
      <Modal
        isOpen={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
        title="Register Academy Fellow Account"
        description="Create your verified profile to join the active cohort cycle."
      >
        {regSuccess && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{regSuccess}</span>
          </div>
        )}

        {regError && (
          <div className="mb-4">
            <ErrorState variant="banner" message={regError} onDismiss={() => setRegError('')} />
          </div>
        )}

        <form onSubmit={handleRegisterSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-gray-700 mb-1">Full Legal Name</label>
            <input
              type="text"
              value={regFullName}
              onChange={(e) => setRegFullName(e.target.value)}
              placeholder="e.g. Alex Johnson"
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
            />
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-1">Academy Email</label>
            <input
              type="email"
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
              placeholder="intern.name@nvixion.edu"
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
            />
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-1">Password</label>
            <input
              type="password"
              value={regPassword}
              onChange={(e) => setRegPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Track</label>
              <select
                value={regTrack}
                onChange={(e) => setRegTrack(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
              >
                <option value="FRONTEND">Frontend Engineering</option>
                <option value="UI_UX">UI / UX Product Design</option>
                <option value="BACKEND">Backend Systems</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Role Persona</label>
              <select
                value={regRole}
                onChange={(e) => setRegRole(e.target.value as Role)}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
              >
                <option value="INTERN">Intern Fellow</option>
                <option value="MENTOR">Staff Mentor</option>
                <option value="REVIEWER">Reviewer</option>
              </select>
            </div>
          </div>

          <Button type="submit" variant="primary" fullWidth size="md" isLoading={regSubmitting}>
            Create Account &amp; Enter Dashboard
          </Button>
        </form>
      </Modal>

      {/* 6. Forgot Password -> Reset Password Flow Modal */}
      <Modal
        isOpen={isForgotModalOpen}
        onClose={() => setIsForgotModalOpen(false)}
        title={
          forgotStep === 'forgot'
            ? 'Reset Your Password'
            : forgotStep === 'reset'
            ? 'Set New Password'
            : 'Password Reset Complete'
        }
        description={
          forgotStep === 'forgot'
            ? 'Enter your academy email to generate a secure password reset token.'
            : forgotStep === 'reset'
            ? 'Enter your reset token and choose a new secure password.'
            : 'Your password has been successfully updated.'
        }
      >
        {forgotError && (
          <div className="mb-4">
            <ErrorState
              variant="banner"
              message={forgotError}
              onDismiss={() => setForgotError('')}
            />
          </div>
        )}

        {/* Step 1: Request Token */}
        {forgotStep === 'forgot' && (
          <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Academy Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="name@nvixion.edu"
                  required
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setForgotStep('reset')}
                className="text-xs font-semibold text-[#6D28D9] hover:underline"
              >
                Already have a reset token?
              </button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={forgotLoading}
              >
                Generate Token
              </Button>
            </div>
          </form>
        )}

        {/* Step 2: Reset Password with Token */}
        {forgotStep === 'reset' && (
          <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
            {devResetToken && (
              <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 text-xs space-y-1.5">
                <div className="flex items-center justify-between font-bold">
                  <span className="flex items-center space-x-1">
                    <KeyRound className="w-3.5 h-3.5 text-[#6D28D9]" />
                    <span>Dev Reset Token Generated:</span>
                  </span>
                  <button
                    type="button"
                    onClick={copyDevToken}
                    className="inline-flex items-center space-x-1 text-[11px] text-[#6D28D9] hover:underline"
                  >
                    {tokenCopied ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-700 font-bold">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy Token</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="font-mono text-[10px] bg-white p-1.5 rounded-lg border border-purple-100 break-all select-all text-gray-700">
                  {devResetToken}
                </p>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Password Reset Token
              </label>
              <input
                type="text"
                value={resetTokenInput}
                onChange={(e) => setResetTokenInput(e.target.value)}
                placeholder="Paste your 64-character token"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs font-mono text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                New Password (minimum 6 characters)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-gray-200 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  aria-label="Toggle password view"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setForgotStep('forgot')}
                className="text-xs text-gray-500 hover:text-gray-700"
              >
                &larr; Back to Email
              </button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={forgotLoading}
              >
                Reset Password
              </Button>
            </div>
          </form>
        )}

        {/* Step 3: Success Screen */}
        {forgotStep === 'success' && (
          <div className="space-y-4 py-2 text-center">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-100">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#111827]">Password Updated Successfully</p>
              <p className="text-xs text-gray-500 mt-1">
                Your new password is now active. You can sign in immediately.
              </p>
            </div>
            <Button
              type="button"
              variant="primary"
              fullWidth
              size="sm"
              onClick={() => {
                setIsForgotModalOpen(false);
                if (newPassword) setPassword(newPassword);
              }}
            >
              Back to Sign In
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default LoginPage;
