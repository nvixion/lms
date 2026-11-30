import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import {
  User,
  Shield,
  Sparkles,
  ArrowRight,
  Loader2,
  AlertCircle,
  X,
  Mail,
} from 'lucide-react';
import type { GoogleAuthPayload } from '../../services/auth.service';

/**
 * Official multi-color Google 'G' brand SVG icon
 */
export const GoogleIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
    />
  </svg>
);

interface DemoAccount {
  name: string;
  email: string;
  role: 'INTERN' | 'MENTOR' | 'REVIEWER' | 'ADMIN';
  roleLabel: string;
  avatarColor: string;
  description: string;
}

const DEMO_GOOGLE_ACCOUNTS: DemoAccount[] = [
  {
    name: 'Elena Rostova',
    email: 'elena.rostova@nvixion.edu',
    role: 'INTERN',
    roleLabel: 'Frontend Engineering Fellow',
    avatarColor: 'bg-gradient-to-br from-purple-500 to-indigo-600',
    description: 'Specialization: Concurrency & Virtualized Grids (Track 2)',
  },
  {
    name: 'Marcus Vance',
    email: 'marcus.vance@nvixion.edu',
    role: 'MENTOR',
    roleLabel: 'Principal Architect & Lead Mentor',
    avatarColor: 'bg-gradient-to-br from-emerald-500 to-teal-700',
    description: 'Weekly 1:1 Reviews, Rubric Defense & Milestone Approvals',
  },
  {
    name: 'Sarah Al-Mansoor',
    email: 'sarah.mansoor@nvixion.edu',
    role: 'REVIEWER',
    roleLabel: 'Evaluation Lead & Peer Reviewer',
    avatarColor: 'bg-gradient-to-br from-blue-500 to-indigo-700',
    description: 'Cohort Milestone Queue & Rubric Benchmark Calibration',
  },
  {
    name: 'Dev Patel',
    email: 'admin@nvixion.academy',
    role: 'ADMIN',
    roleLabel: 'Academy Systems Administrator',
    avatarColor: 'bg-gradient-to-br from-rose-500 to-purple-800',
    description: 'Full Platform Governance, Tracks, Audit Logs & Cohort Control',
  },
];

interface DevGooglePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectAccount: (payload: GoogleAuthPayload) => Promise<void>;
  isSubmitting: boolean;
  error?: string;
}

const DevGooglePickerModal: React.FC<DevGooglePickerModalProps> = ({
  isOpen,
  onClose,
  onSelectAccount,
  isSubmitting,
  error,
}) => {
  const [customName, setCustomName] = useState('');
  const [customEmail, setCustomEmail] = useState('');
  const [customError, setCustomError] = useState('');

  if (!isOpen) return null;

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customEmail.trim()) {
      setCustomError('Please enter a valid Google email address.');
      return;
    }
    setCustomError('');
    const email = customEmail.trim().toLowerCase();
    const fullName = customName.trim() || email.split('@')[0];
    const googleId = `google_demo_${email.replace(/[^a-zA-Z0-9]/g, '_')}`;

    await onSelectAccount({
      email,
      fullName,
      googleId,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="google-modal-title"
    >
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden transform transition-all">
        {/* Top Google Header Strip */}
        <div className="p-6 bg-gradient-to-r from-gray-50 via-white to-purple-50/30 border-b border-gray-100 flex items-start justify-between">
          <div className="flex items-start space-x-3.5">
            <div className="w-10 h-10 rounded-2xl bg-white shadow-sm border border-gray-200/80 flex items-center justify-center shrink-0">
              <GoogleIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 id="google-modal-title" className="text-base font-extrabold text-gray-900">
                  Google Sign-In
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                  Dev Mode
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Choose a pre-configured demo Google account or test custom credentials.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center space-x-2 animate-fadeIn">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* 1-Click Demo Profiles */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-400">
                One-Click Demo Google Accounts
              </span>
              <span className="text-[10px] text-gray-400 font-medium">Instant Session</span>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {DEMO_GOOGLE_ACCOUNTS.map((account) => {
                const googleId = `google_demo_${account.email.replace(/[^a-zA-Z0-9]/g, '_')}`;
                return (
                  <button
                    key={account.email}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() =>
                      onSelectAccount({
                        email: account.email,
                        fullName: account.name,
                        googleId,
                      })
                    }
                    className="w-full text-left p-3 rounded-2xl border border-gray-200/90 hover:border-[#6D28D9] hover:bg-purple-50/30 transition-all flex items-center justify-between group disabled:opacity-60 cursor-pointer"
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl ${account.avatarColor} text-white font-black text-xs flex items-center justify-center shrink-0 shadow-xs`}
                      >
                        {account.name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-xs text-gray-900 group-hover:text-[#6D28D9] transition-colors truncate">
                            {account.name}
                          </span>
                          <span
                            className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase tracking-wider ${
                              account.role === 'ADMIN'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : account.role === 'MENTOR'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : account.role === 'REVIEWER'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : 'bg-purple-50 text-purple-700 border border-purple-200'
                            }`}
                          >
                            {account.role}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-500 font-mono truncate">
                          {account.email}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 pl-2">
                      <div className="w-7 h-7 rounded-lg bg-gray-100 group-hover:bg-[#6D28D9] group-hover:text-white text-gray-400 flex items-center justify-center transition-all">
                        {isSubmitting ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ArrowRight className="w-3.5 h-3.5" />
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Divider */}
          <div className="relative my-4 text-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200" />
            </div>
            <span className="relative bg-white px-3 text-[10px] uppercase font-bold tracking-wider text-gray-400">
              OR SIGN IN AS CUSTOM TEST USER
            </span>
          </div>

          {/* Custom Google User Form */}
          <form onSubmit={handleCustomSubmit} className="space-y-3">
            {customError && (
              <p className="text-[11px] text-red-600 font-medium">{customError}</p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="e.g. Alex Chen"
                    disabled={isSubmitting}
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-gray-200 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                  Google Email *
                </label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={customEmail}
                    onChange={(e) => setCustomEmail(e.target.value)}
                    placeholder="alex.chen@gmail.com"
                    required
                    disabled={isSubmitting}
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-gray-200 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-bold transition-all flex items-center justify-center space-x-2 shadow-xs cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Authenticating with Google...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Authenticate Custom Google User</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Modal Footer Notice */}
        <div className="px-6 py-3 bg-gray-50 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
          <span className="flex items-center space-x-1">
            <Shield className="w-3.5 h-3.5 text-gray-400" />
            <span>Mock Google OAuth 2.0 Identity Flow</span>
          </span>
          <span className="font-mono text-[10px] text-gray-400">POST /api/auth/google</span>
        </div>
      </div>
    </div>
  );
};

export interface GoogleSignInButtonProps {
  label?: string;
  className?: string;
  onSuccess?: () => void;
  onError?: (error: string) => void;
  disabled?: boolean;
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  label = 'Continue with Google',
  className = '',
  onSuccess,
  onError,
  disabled = false,
}) => {
  const navigate = useNavigate();
  const { loginWithGoogle } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isDevModalOpen, setIsDevModalOpen] = useState(false);

  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  const redirectAfterAuth = useCallback(
    (userRole?: string) => {
      if (userRole === 'MENTOR' || userRole === 'REVIEWER') {
        navigate('/review-queue');
      } else if (userRole === 'ADMIN') {
        navigate('/cohorts');
      } else {
        navigate('/dashboard');
      }
    },
    [navigate]
  );

  const handleGoogleAuth = useCallback(
    async (payload: GoogleAuthPayload) => {
      setIsSubmitting(true);
      setErrorMessage('');
      try {
        const response = await loginWithGoogle(payload);
        setIsDevModalOpen(false);
        if (onSuccess) {
          onSuccess();
        } else {
          redirectAfterAuth(response.user?.role);
        }
      } catch (err: unknown) {
        const errObj = err as {
          response?: { data?: { message?: string } };
          message?: string;
        };
        const msg =
          errObj.response?.data?.message ||
          errObj.message ||
          'Failed to authenticate with Google.';
        setErrorMessage(msg);
        if (onError) {
          onError(msg);
        }
      } finally {
        setIsSubmitting(false);
      }
    },
    [loginWithGoogle, onSuccess, onError, redirectAfterAuth]
  );

  const handleButtonClick = async () => {
    setErrorMessage('');

    // If real Google Client ID is configured, trigger Google Identity Services
    if (googleClientId) {
      setIsSubmitting(true);
      try {
        // Load gsi client script dynamically if not present
        if (!document.getElementById('google-gsi-client')) {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement('script');
            script.id = 'google-gsi-client';
            script.src = 'https://accounts.google.com/gsi/client';
            script.async = true;
            script.defer = true;
            script.onload = () => resolve();
            script.onerror = () => reject(new Error('Failed to load Google Identity SDK'));
            document.head.appendChild(script);
          });
        }

        const win = window as unknown as {
          google?: {
            accounts?: {
              id?: {
                initialize: (cfg: {
                  client_id: string;
                  callback: (res: { credential?: string }) => void;
                }) => void;
                prompt: (cb?: (notification: { isNotDisplayed?: () => boolean }) => void) => void;
              };
            };
          };
        };

        if (win.google?.accounts?.id) {
          win.google.accounts.id.initialize({
            client_id: googleClientId,
            callback: (res: { credential?: string }) => {
              if (res.credential) {
                void handleGoogleAuth({ idToken: res.credential });
              }
            },
          });
          win.google.accounts.id.prompt();
          setIsSubmitting(false);
          return;
        }
      } catch {
        // Fallback to dev modal if GSI fails or is blocked
      }
      setIsSubmitting(false);
    }

    // Default / Local Dev Mode: Open dev account picker modal
    setIsDevModalOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleButtonClick}
        disabled={disabled || isSubmitting}
        className={`w-full flex items-center justify-center space-x-2.5 px-4 py-2.5 rounded-xl border border-gray-200/90 bg-white hover:bg-gray-50/80 active:bg-gray-100/90 text-xs font-semibold text-gray-700 shadow-2xs hover:shadow-xs transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
      >
        {isSubmitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin text-gray-500" />
            <span>Connecting to Google...</span>
          </>
        ) : (
          <>
            <GoogleIcon className="w-4 h-4 shrink-0" />
            <span>{label}</span>
          </>
        )}
      </button>

      {/* Dev Mode Account Picker Modal */}
      <DevGooglePickerModal
        isOpen={isDevModalOpen}
        onClose={() => setIsDevModalOpen(false)}
        onSelectAccount={handleGoogleAuth}
        isSubmitting={isSubmitting}
        error={errorMessage}
      />
    </>
  );
};

export default GoogleSignInButton;
