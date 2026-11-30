import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowRight, ArrowLeft, CheckCircle2, Shield, KeyRound, AlertCircle, Copy, Check } from 'lucide-react';
import { authService } from '../../services/auth.service';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [devToken, setDevToken] = useState('');
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    if (!email.trim() || !email.includes('@')) {
      setErrorMessage('Please enter a valid academy email address.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await authService.forgotPassword(email.trim());
      setIsSent(true);
      if (res && res.resetToken) {
        setDevToken(res.resetToken);
      }
    } catch (err: unknown) {
      const errObj = err as { response?: { data?: { message?: string } }; message?: string };
      setErrorMessage(
        errObj.response?.data?.message || errObj.message || 'Unable to process reset request. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (!devToken) return;
    navigator.clipboard.writeText(devToken);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
          {!isSent ? (
            /* Request Reset Link View (Figma 2017:2956) */
            <>
              <div className="space-y-1 text-center">
                <div className="w-12 h-12 rounded-2xl bg-purple-50 text-[#6D28D9] flex items-center justify-center mx-auto mb-3">
                  <KeyRound className="w-6 h-6" />
                </div>
                <h1 className="text-2xl font-black text-gray-950 tracking-tight">
                  Reset your password
                </h1>
                <p className="text-xs text-gray-500 leading-relaxed max-w-sm mx-auto">
                  Enter your registered academy email address and we&apos;ll issue a cryptographically signed recovery token.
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
                  <label className="block font-bold text-gray-800 mb-1">Academy Email</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@nvixion.edu"
                      required
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 px-4 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white font-bold text-sm shadow-md transition-all flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
                >
                  {isLoading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Send Recovery Token</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                <div className="text-center pt-2">
                  <Link
                    to="/login"
                    className="inline-flex items-center space-x-1.5 text-xs font-semibold text-gray-600 hover:text-[#6D28D9]"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Return to Sign In</span>
                  </Link>
                </div>
              </form>
            </>
          ) : (
            /* Link Sent View (Figma 2017:3052) */
            <div className="space-y-5 text-center text-xs">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-xl font-black text-gray-950">Recovery Link Sent</h2>
                <p className="text-gray-500 leading-relaxed">
                  We have dispatched instructions and a verification code to <span className="font-bold text-gray-800">{email}</span>.
                </p>
              </div>

              {devToken && (
                <div className="p-3 bg-purple-50 rounded-xl border border-purple-200 text-left space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-purple-700">
                    <span>Developer Recovery Token</span>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center space-x-1 text-[#6D28D9] hover:underline"
                    >
                      {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <div className="font-mono text-[11px] bg-white p-2 rounded border border-purple-100 break-all text-gray-800">
                    {devToken}
                  </div>
                </div>
              )}

              <div className="pt-2 space-y-2">
                <Link
                  to={`/reset-password?email=${encodeURIComponent(email)}&token=${encodeURIComponent(devToken)}`}
                  className="block w-full py-3 px-4 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white font-bold text-sm shadow-md transition-all text-center"
                >
                  Enter New Password
                </Link>
                <Link
                  to="/login"
                  className="inline-block text-xs font-semibold text-gray-500 hover:text-gray-900 mt-2"
                >
                  Return to Sign In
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
