import React, { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { Lock, Eye, EyeOff, ArrowRight, CheckCircle2, Shield, KeyRound, AlertCircle } from 'lucide-react';
import { authService, type ResetPasswordPayload } from '../../services/auth.service';

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [email] = useState(() => searchParams.get('email') || '');
  const [token, setToken] = useState(() => searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const hasMinLength = newPassword.length >= 8;
  const hasUppercase = /[A-Z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const isPasswordValid = hasMinLength && hasUppercase && hasNumber;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!token.trim()) {
      setErrorMessage('Reset token is required.');
      return;
    }
    if (!isPasswordValid) {
      setErrorMessage('Password does not meet the 8+ character complexity rules.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setIsLoading(true);
    const payload: ResetPasswordPayload = {
      email: email.trim(),
      token: token.trim(),
      newPassword,
    };

    try {
      await authService.resetPassword(payload);
      setIsSuccess(true);
      setTimeout(() => navigate('/login'), 2500);
    } catch (err: unknown) {
      const errObj = err as { response?: { data?: { message?: string } }; message?: string };
      setErrorMessage(
        errObj.response?.data?.message || errObj.message || 'Failed to reset password. Link may have expired.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FF] text-[#121C2A] flex flex-col justify-between overflow-x-hidden antialiased">
      {/* Top Header */}
      <header className="bg-white border-b border-gray-200/80 px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link to="/login" className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#6D28D9] text-white flex items-center justify-center font-black text-lg shadow-sm">
              nX
            </div>
            <div className="flex items-baseline space-x-1">
              <span className="font-extrabold text-lg tracking-tight text-[#111827]">nviXion</span>
              <span className="font-black text-lg tracking-tight text-[#6D28D9]">Academy</span>
            </div>
          </Link>
          <div className="flex items-center space-x-2 text-xs text-gray-500">
            <Shield className="w-3.5 h-3.5 text-[#6D28D9]" />
            <span>256-Bit SSL Secured</span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="max-w-md w-full bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6">
          {!isSuccess ? (
            /* Set New Password View (Figma 2017:3178) */
            <>
              <div className="space-y-1 text-center">
                <div className="w-12 h-12 rounded-2xl bg-purple-50 text-[#6D28D9] flex items-center justify-center mx-auto mb-3">
                  <KeyRound className="w-6 h-6" />
                </div>
                <h1 className="text-2xl font-black text-gray-950 tracking-tight">
                  Choose New Password
                </h1>
                <p className="text-xs text-gray-500 max-w-sm mx-auto leading-relaxed">
                  Establish a secure passphrase to restore full access to your Academy account.
                </p>
              </div>

              {errorMessage && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-gray-800 mb-1">Reset Verification Token</label>
                  <input
                    type="text"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    placeholder="Enter token from email..."
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 font-mono text-xs text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-800 mb-1">New Password</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••••••"
                      required
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-gray-300 text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-800 mb-1">Confirm New Password</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••••••"
                      required
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                    />
                  </div>
                </div>

                {/* Password Strength Checklist */}
                {newPassword.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 p-2.5 bg-gray-50 rounded-xl text-[11px]">
                    <span className={`flex items-center space-x-1 ${hasMinLength ? 'text-emerald-600 font-bold' : 'text-gray-400'}`}>
                      <span>{hasMinLength ? '✓' : '○'}</span>
                      <span>8+ characters</span>
                    </span>
                    <span className={`flex items-center space-x-1 ${hasUppercase ? 'text-emerald-600 font-bold' : 'text-gray-400'}`}>
                      <span>{hasUppercase ? '✓' : '○'}</span>
                      <span>Uppercase letter</span>
                    </span>
                    <span className={`flex items-center space-x-1 ${hasNumber ? 'text-emerald-600 font-bold' : 'text-gray-400'}`}>
                      <span>{hasNumber ? '✓' : '○'}</span>
                      <span>At least 1 number</span>
                    </span>
                    <span className={`flex items-center space-x-1 ${confirmPassword && newPassword === confirmPassword ? 'text-emerald-600 font-bold' : 'text-gray-400'}`}>
                      <span>{confirmPassword && newPassword === confirmPassword ? '✓' : '○'}</span>
                      <span>Passwords match</span>
                    </span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 px-4 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white font-bold text-sm shadow-md transition-all flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
                >
                  {isLoading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Update Password &amp; Sign In</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </>
          ) : (
            /* Password Reset Success View (Figma 2017:3316) */
            <div className="space-y-4 text-center text-xs">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-xl font-black text-gray-950">Password Successfully Updated</h2>
                <p className="text-gray-500 leading-relaxed">
                  Your credentials have been refreshed. Redirecting you to the Academy Portal...
                </p>
              </div>
              <div className="pt-2">
                <Link
                  to="/login"
                  className="inline-block w-full py-3 px-4 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white font-bold text-sm shadow-md text-center"
                >
                  Proceed to Sign In
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-gray-400">
        &copy; 2025 nviXion Academy. ISO 27001 Verified Recovery Infrastructure.
      </footer>
    </div>
  );
};
