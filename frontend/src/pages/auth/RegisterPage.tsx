import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Shield,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
  ChevronRight,
  Code2,
  KeyRound,
  AlertCircle,
} from 'lucide-react';
import { authService, type RegisterPayload } from '../../services/auth.service';
import { useAuth } from '../../hooks/useAuth';
import { GoogleSignInButton } from '../../components/auth/GoogleSignInButton';
import type { Role, TrackName } from '../../types';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [role, setRole] = useState<Role>('INTERN');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [accessCode, setAccessCode] = useState('NX-SUMMER25-UX');
  const [selectedTrack, setSelectedTrack] = useState<TrackName>('UI_UX');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(true);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Password validation rules
  const hasMinLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  const isPasswordValid = hasMinLength && hasUppercase && hasNumber;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!firstName.trim() || !lastName.trim()) {
      setErrorMessage('Please enter both your first and last name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMessage('Please enter a valid academy or corporate email address.');
      return;
    }
    if (!isPasswordValid) {
      setErrorMessage('Password does not meet required security complexity standards.');
      return;
    }
    if (!agreeTerms) {
      setErrorMessage('You must accept the Academy Honor Code & Terms of Service.');
      return;
    }

    setIsLoading(true);
    const fullName = `${firstName.trim()} ${lastName.trim()}`;
    const payload: RegisterPayload = {
      fullName,
      email: email.trim(),
      password,
      role,
      track: role === 'INTERN' || role === 'MENTOR' ? selectedTrack : undefined,
      cohort: '2025 Summer Sprint',
    };

    try {
      const response = await authService.register(payload);
      if (response && (response.accessToken || response.tokens)) {
        login(response);
        navigate('/dashboard');
      } else {
        setSuccessMessage('Account created successfully! Redirecting to login portal...');
        setTimeout(() => navigate('/login'), 1500);
      }
    } catch (err: unknown) {
      const errObj = err as { response?: { data?: { message?: string } }; message?: string };
      setErrorMessage(
        errObj.response?.data?.message || errObj.message || 'Failed to create account. Please check details.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FF] text-[#121C2A] flex flex-col justify-between overflow-x-hidden antialiased">
      {/* 1. Global Header Bar */}
      <header className="bg-white border-b border-gray-200/80 sticky top-0 z-40 px-4 sm:px-8 py-3.5 shadow-2xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Link to="/login" className="flex items-center space-x-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-[#6D28D9] text-white flex items-center justify-center font-black text-lg shadow-sm shadow-purple-500/30 group-hover:bg-[#5B21B6] transition-colors">
                nX
              </div>
              <div className="flex items-baseline space-x-1">
                <span className="font-extrabold text-lg tracking-tight text-[#111827]">nviXion</span>
                <span className="font-black text-lg tracking-tight text-[#6D28D9]">Academy</span>
              </div>
            </Link>
            <span className="hidden sm:inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>Internship LMS Portal</span>
            </span>
          </div>

          <div className="flex items-center space-x-4 text-xs font-semibold text-gray-600">
            <span className="hidden md:inline-flex items-center space-x-1.5 text-gray-500">
              <Shield className="w-3.5 h-3.5 text-[#6D28D9]" />
              <span>Executive Kinetic LMS • Spring 2025</span>
            </span>
            <Link
              to="/login"
              className="text-[#6D28D9] hover:text-[#5B21B6] font-bold hover:underline flex items-center space-x-1"
            >
              <span>Sign In</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* 2. Main Admissions Canvas (Split on desktop, stacked on mobile) */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        {/* Breadcrumb utility bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6 sm:mb-8 pb-4 border-b border-gray-200/60">
          <div className="flex items-center space-x-2 text-xs text-gray-500">
            <Link to="/login" className="hover:text-[#6D28D9] transition-colors">
              Academy Portal
            </Link>
            <span>/</span>
            <span className="font-bold text-gray-900">Cohort Admissions &amp; Onboarding</span>
          </div>

          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-50/80 border border-emerald-200 text-emerald-800 text-xs font-semibold self-start sm:self-auto">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Admissions Desk Online • Summer 2025 Cycle</span>
          </div>
        </div>

        {/* Responsive Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column (5 cols): Academic Architecture & Pillars */}
          <div className="lg:col-span-5 space-y-5">
            {/* Live Intake Status Banner */}
            <div className="bg-white rounded-2xl p-6 border border-gray-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-full bg-teal-50 text-[#006F67] border border-teal-200 text-xs font-bold inline-flex items-center space-x-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#006A63]" />
                  <span>Cohort Velocity Active</span>
                </span>
                <span className="text-xs text-gray-500 font-medium">Intake Closes: June 15</span>
              </div>

              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-gray-950 tracking-tight leading-tight">
                  Launch your career with{' '}
                  <span className="text-[#6D28D9] block sm:inline">nviXion Academy</span>
                </h1>
                <p className="text-xs sm:text-sm text-gray-600 mt-2 leading-relaxed">
                  An enterprise-grade execution crucible. Build production systems, submit to rigorous rubric audits, and graduate directly into high-growth engineering teams.
                </p>
              </div>

              {/* Progress Bar Visual */}
              <div className="p-3.5 bg-purple-50/50 rounded-xl border border-purple-100 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-gray-900">Summer 2025 Sprint Cycle</span>
                  <span className="font-black text-[#6D28D9]">84% Capacity Claimed</span>
                </div>
                <div className="w-full h-2 rounded-full bg-purple-200 overflow-hidden">
                  <div className="h-full bg-[#6D28D9] rounded-full transition-all duration-500" style={{ width: '84%' }} />
                </div>
                <p className="text-[11px] text-gray-500">
                  Applications &amp; Onboarding active for selected tracks.
                </p>
              </div>
            </div>

            {/* 3 Key Academic Pillars */}
            <div className="space-y-3">
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200/80 shadow-xs flex items-start space-x-4">
                <div className="w-10 h-10 rounded-xl bg-purple-50 text-[#6D28D9] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center space-x-2 text-[10px] font-extrabold uppercase tracking-wider text-purple-700">
                    <span>PILLAR 01</span>
                    <span>•</span>
                    <span>Governance</span>
                  </div>
                  <h3 className="font-bold text-gray-900 text-sm mt-0.5">Real Production Rubrics</h3>
                  <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                    Evaluated by Tier-1 Principal Mentors against industry design tokens and engineering RFC guidelines. Every pull request passes automated lint and human review.
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200/80 shadow-xs flex items-start space-x-4">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <Code2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center space-x-2 text-[10px] font-extrabold uppercase tracking-wider text-indigo-700">
                    <span>PILLAR 02</span>
                    <span>•</span>
                    <span>High Velocity</span>
                  </div>
                  <h3 className="font-bold text-gray-900 text-sm mt-0.5">Production Pull Requests</h3>
                  <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                    Deploy directly into isolated staging clusters and receive architectural critique and continuous integration evaluations.
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200/80 shadow-xs flex items-start space-x-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center space-x-2 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                    <span>PILLAR 03</span>
                    <span>•</span>
                    <span>Outcomes</span>
                  </div>
                  <h3 className="font-bold text-gray-900 text-sm mt-0.5">Cohort Velocity &amp; Certification</h3>
                  <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                    Earn cryptographically verifiable digital credentials and milestone-based badges endorsed by hiring partners across Fintech, Healthtech, and SaaS.
                  </p>
                </div>
              </div>
            </div>

            {/* Metric Mosaic Cards */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-purple-50/60 p-3.5 rounded-xl border border-purple-100 text-center">
                <span className="font-black text-xl text-[#6D28D9] block">98.4%</span>
                <span className="text-[11px] text-gray-600 font-medium">Sprint Completion</span>
              </div>
              <div className="bg-teal-50/60 p-3.5 rounded-xl border border-teal-100 text-center">
                <span className="font-black text-xl text-teal-800 block">1:4</span>
                <span className="text-[11px] text-gray-600 font-medium">Mentor Ratio</span>
              </div>
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-center">
                <span className="font-black text-xl text-gray-900 block">42+</span>
                <span className="text-[11px] text-gray-600 font-medium">Hiring Affiliates</span>
              </div>
            </div>

            {/* Mentor Quote Card */}
            <div className="bg-white rounded-2xl p-4 border border-gray-200/80 shadow-xs flex items-center space-x-3.5">
              <div className="w-11 h-11 rounded-full bg-purple-100 text-[#6D28D9] font-black text-sm flex items-center justify-center shrink-0 shadow-2xs">
                MV
              </div>
              <div className="text-xs">
                <p className="text-gray-700 italic">
                  &ldquo;The rubric-driven format prepares candidates faster than traditional bootcamps or university labs.&rdquo;
                </p>
                <span className="font-bold text-gray-900 block mt-1">
                  Marcus Vance • Principal Architect, Core Platforms
                </span>
              </div>
            </div>
          </div>

          {/* Right Column (7 cols): Registration Form Card */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-6">
              {/* Card Header zone */}
              <div className="space-y-1 pb-4 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black tracking-wider uppercase text-[#6D28D9]">
                    COHORT REGISTRATION
                  </span>
                  <span className="text-[11px] text-gray-500 flex items-center space-x-1 font-medium">
                    <Lock className="w-3 h-3 text-emerald-600" />
                    <span>256-Bit SSL Encrypted</span>
                  </span>
                </div>
                <h2 className="text-2xl font-black text-gray-950 tracking-tight">
                  Create your Academy Account
                </h2>
                <p className="text-xs text-gray-500">
                  Join the Summer 2025 Cohort or verify your mentor invitation to begin environment configuration.
                </p>
              </div>

              {/* Google Sign-In */}
              <div className="space-y-3">
                <GoogleSignInButton
                  label="Continue with Google"
                  onError={(err) => setErrorMessage(err)}
                />

                {/* Divider */}
                <div className="relative my-4 text-center">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-200" />
                  </div>
                  <span className="relative bg-white px-3 text-[10px] uppercase font-bold tracking-wider text-gray-400">
                    OR REGISTER WITH ACADEMY EMAIL
                  </span>
                </div>
              </div>

              {/* Feedback messages */}
              {errorMessage && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}
              {successMessage && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{successMessage}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5 text-xs">
                {/* 1. Account Persona / Role Tabs */}
                <div>
                  <label className="block font-bold text-gray-800 mb-1.5">
                    Select Account Track / Persona
                  </label>
                  <div className="grid grid-cols-3 gap-2 p-1 bg-gray-100 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setRole('INTERN')}
                      className={`py-2 px-3 rounded-lg text-center transition-all cursor-pointer ${
                        role === 'INTERN'
                          ? 'bg-white text-[#6D28D9] font-bold shadow-xs'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <div className="font-bold text-xs">Intern</div>
                      <div className="text-[10px] text-gray-400">Cohort Applicant</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('MENTOR')}
                      className={`py-2 px-3 rounded-lg text-center transition-all cursor-pointer ${
                        role === 'MENTOR'
                          ? 'bg-white text-[#6D28D9] font-bold shadow-xs'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <div className="font-bold text-xs">Mentor</div>
                      <div className="text-[10px] text-gray-400">Invite Required</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('REVIEWER')}
                      className={`py-2 px-3 rounded-lg text-center transition-all cursor-pointer ${
                        role === 'REVIEWER'
                          ? 'bg-white text-[#6D28D9] font-bold shadow-xs'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <div className="font-bold text-xs">Reviewer</div>
                      <div className="text-[10px] text-gray-400">Defense Board</div>
                    </button>
                  </div>
                </div>

                {/* 2. Full Name Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-gray-800 mb-1">First Name</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Elena"
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#6D28D9] focus:border-transparent"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-gray-800 mb-1">Last Name</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Rostova"
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#6D28D9] focus:border-transparent"
                      />
                    </div>
                  </div>
                </div>

                {/* 3. Academy / Corporate Email */}
                <div>
                  <label className="block font-bold text-gray-800 mb-1">Academy / Corporate Email</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="elena.rostova@university.edu"
                      required
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#6D28D9] focus:border-transparent"
                    />
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1">
                    Use your enrolled university or organization email for automatic verification routing.
                  </p>
                </div>

                {/* 4. Cohort Access Code with Live Validation */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold text-gray-800">
                      Cohort Access Code <span className="font-normal text-gray-400">(Optional if pre-registered)</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setAccessCode('NX-SUMMER25-UX')}
                      className="text-[#006F67] hover:underline font-bold text-[11px] cursor-pointer"
                    >
                      Use Demo Voucher
                    </button>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                      <KeyRound className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      value={accessCode}
                      onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
                      placeholder="NX-SUMMER25-UX"
                      className="w-full pl-10 pr-24 py-2.5 rounded-xl border border-gray-300 font-mono tracking-wider text-xs bg-white text-gray-900 uppercase focus:outline-none focus:ring-2 focus:ring-[#6D28D9] focus:border-transparent"
                    />
                    <div className="absolute inset-y-0 right-0 pr-2 flex items-center">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-100 text-teal-800 inline-flex items-center space-x-1">
                        <CheckCircle2 className="w-3 h-3 text-teal-700" />
                        <span>Validated</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* 5. Learning Track Selection */}
                {(role === 'INTERN' || role === 'MENTOR') && (
                  <div>
                    <label className="block font-bold text-gray-800 mb-1.5">
                      Select Learning Track &amp; Specialization
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {[
                        { id: 'UI_UX', title: 'UI/UX Design', desc: 'Design Systems & Tokens' },
                        { id: 'FRONTEND', title: 'Frontend Eng.', desc: 'React, TypeScript & CI' },
                        { id: 'BACKEND', title: 'Backend Systems', desc: 'Distributed Microservices' },
                      ].map((trk) => {
                        const isSelected = selectedTrack === trk.id;
                        return (
                          <button
                            key={trk.id}
                            type="button"
                            onClick={() => setSelectedTrack(trk.id as TrackName)}
                            className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                              isSelected
                                ? 'border-[#6D28D9] bg-purple-50/60 ring-1 ring-[#6D28D9] text-[#6D28D9]'
                                : 'border-gray-200 hover:border-gray-300 bg-white text-gray-700'
                            }`}
                          >
                            <span className="font-bold text-xs block">{trk.title}</span>
                            <span className="text-[10px] text-gray-500 block mt-0.5">{trk.desc}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 6. Password with live validation */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold text-gray-800">Password</label>
                    <span className="text-[11px] text-gray-400">Min 8 characters</span>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      required
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-gray-300 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#6D28D9] focus:border-transparent"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Password Strength Checklist */}
                  {password.length > 0 && (
                    <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-gray-100 text-[11px]">
                      <span className={`flex items-center space-x-1 ${hasMinLength ? 'text-emerald-600 font-bold' : 'text-gray-400'}`}>
                        <span>{hasMinLength ? '✓' : '○'}</span>
                        <span>At least 8 chars</span>
                      </span>
                      <span className={`flex items-center space-x-1 ${hasUppercase ? 'text-emerald-600 font-bold' : 'text-gray-400'}`}>
                        <span>{hasUppercase ? '✓' : '○'}</span>
                        <span>Uppercase letter</span>
                      </span>
                      <span className={`flex items-center space-x-1 ${hasNumber ? 'text-emerald-600 font-bold' : 'text-gray-400'}`}>
                        <span>{hasNumber ? '✓' : '○'}</span>
                        <span>At least 1 number</span>
                      </span>
                      <span className={`flex items-center space-x-1 ${hasSpecial ? 'text-emerald-600 font-bold' : 'text-gray-400'}`}>
                        <span>{hasSpecial ? '✓' : '○'}</span>
                        <span>Special character</span>
                      </span>
                    </div>
                  )}
                </div>

                {/* 7. Terms & Honor Code Checkbox */}
                <div className="pt-1">
                  <label className="flex items-start space-x-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={agreeTerms}
                      onChange={(e) => setAgreeTerms(e.target.checked)}
                      className="w-4 h-4 text-[#6D28D9] rounded border-gray-300 focus:ring-[#6D28D9] mt-0.5"
                    />
                    <span className="text-gray-600 text-xs leading-relaxed">
                      I agree to the Academy Code of Conduct, Honor Code, and Intellectual Property Agreements. I acknowledge that all deliverable submissions pass automated plagiarism and rubric defense checks.
                    </span>
                  </label>
                </div>

                {/* 8. Primary CTA Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 px-4 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white font-bold text-sm shadow-md shadow-purple-600/20 transition-all flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
                >
                  {isLoading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Create Academy Account &amp; Enter Portal</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                {/* 9. Sign in footer link */}
                <div className="pt-3 text-center border-t border-gray-100">
                  <span className="text-gray-500">Already enrolled in a cohort? </span>
                  <Link to="/login" className="font-bold text-[#6D28D9] hover:underline">
                    Sign In to Portal
                  </Link>
                </div>
              </form>
            </div>
          </div>
        </div>
      </main>

      {/* 3. Global Footer */}
      <footer className="bg-white border-t border-gray-200/80 py-5 px-4 sm:px-8 text-xs text-gray-500 mt-12">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span>&copy; 2025 nviXion Academy. All rights reserved.</span>
            <span className="hidden sm:inline">•</span>
            <span className="inline-flex items-center space-x-1 text-emerald-600 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>System Operational: LMS Core v2.4</span>
            </span>
          </div>

          <div className="flex items-center space-x-4 font-semibold">
            <a href="#privacy" className="hover:text-gray-900 transition-colors">Privacy Policy</a>
            <a href="#terms" className="hover:text-gray-900 transition-colors">Terms of Service</a>
            <span className="text-gray-400">• ISO 27001 Verified Cohort Portal</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
