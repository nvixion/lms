import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Mail, CheckCircle2, Shield, ArrowRight, RefreshCw, AlertTriangle } from 'lucide-react';

export const EmailVerificationPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [email] = useState(() => searchParams.get('email') || '');
  const [status, setStatus] = useState<'pending' | 'success' | 'expired'>(() => {
    const s = searchParams.get('status');
    if (s === 'success') return 'success';
    if (s === 'expired') return 'expired';
    return 'pending';
  });
  const [isResending, setIsResending] = useState(false);
  const [resendNotice, setResendNotice] = useState('');

  const handleResend = () => {
    setIsResending(true);
    setTimeout(() => {
      setIsResending(false);
      setResendNotice('New verification link dispatched to your inbox.');
      setTimeout(() => setResendNotice(''), 3000);
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FF] text-[#121C2A] flex flex-col justify-between overflow-x-hidden antialiased">
      {/* Header */}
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
            <span>Identity Governance Active</span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="max-w-md w-full bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6 text-center text-xs">
          {status === 'pending' && (
            /* Check Your Inbox View (Figma 2007:1065) */
            <>
              <div className="w-14 h-14 rounded-2xl bg-purple-50 text-[#6D28D9] flex items-center justify-center mx-auto mb-2">
                <Mail className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h1 className="text-2xl font-black text-gray-950 tracking-tight">
                  Verify your email
                </h1>
                <p className="text-gray-500 leading-relaxed">
                  We&apos;ve sent a verification handshake to{' '}
                  <span className="font-bold text-gray-800">{email || 'your registered inbox'}</span>. Please click the link inside to unlock your cohort seat.
                </p>
              </div>

              {resendNotice && (
                <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-[#6D28D9] font-bold">
                  {resendNotice}
                </div>
              )}

              <div className="pt-2 space-y-3">
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={isResending}
                  className="w-full py-3 px-4 rounded-xl border border-gray-300 hover:border-gray-400 font-bold text-gray-700 hover:bg-gray-50 transition-all flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isResending ? 'animate-spin' : ''}`} />
                  <span>Resend Verification Email</span>
                </button>
                <div>
                  <button
                    type="button"
                    onClick={() => setStatus('success')}
                    className="text-[11px] text-[#6D28D9] hover:underline font-semibold"
                  >
                    Simulate Verification Confirmation
                  </button>
                </div>
              </div>
            </>
          )}

          {status === 'success' && (
            /* Success View (Figma 2007:1175) */
            <>
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-2">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h1 className="text-2xl font-black text-gray-950 tracking-tight">
                  Email Verified!
                </h1>
                <p className="text-gray-500 leading-relaxed">
                  Your identity has been confirmed and your account is active for the Spring 2025 cohort cycle.
                </p>
              </div>

              <div className="pt-3">
                <Link
                  to="/login"
                  className="w-full py-3 px-4 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white font-bold text-sm shadow-md transition-all flex items-center justify-center space-x-2"
                >
                  <span>Enter Academy Portal</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </>
          )}

          {status === 'expired' && (
            /* Expired View (Figma 2007:1282) */
            <>
              <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-2">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h1 className="text-2xl font-black text-gray-950 tracking-tight">
                  Verification Link Expired
                </h1>
                <p className="text-gray-500 leading-relaxed">
                  Verification tokens expire after 24 hours for security. Request a new token below.
                </p>
              </div>

              <div className="pt-3 space-y-2">
                <button
                  type="button"
                  onClick={() => setStatus('pending')}
                  className="w-full py-3 px-4 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white font-bold text-sm shadow-md transition-all"
                >
                  Request New Link
                </button>
                <Link to="/login" className="block text-gray-500 hover:text-gray-800 text-xs font-semibold pt-1">
                  Back to Sign In
                </Link>
              </div>
            </>
          )}

          <div className="border-t border-gray-100 pt-3">
            <Link to="/login" className="text-gray-500 hover:text-gray-800 font-semibold">
              Return to Login Portal
            </Link>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-gray-400">
        &copy; 2025 nviXion Academy. ISO 27001 Certified Security.
      </footer>
    </div>
  );
};
