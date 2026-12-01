import { Check, Copy, KeyRound, LifeBuoy, Lock, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { KoraLogo } from '../../components/shared/KoraLogo';
import { koraApi } from '../../services/api';
import { useAdminAuthStore } from './useAdminAuthStore';

type AuthMode = 'claim' | 'login' | 'recover';

export function AdminAuthGate({ children }: { children: ReactNode }) {
  const { token, setToken } = useAdminAuthStore();

  const [checking, setChecking] = useState(true);
  const [mode, setMode] = useState<AuthMode>('login');
  const [envPasscodeActive, setEnvPasscodeActive] = useState(false);
  const [hasRecoveryCode, setHasRecoveryCode] = useState(false);

  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [recoveryInput, setRecoveryInput] = useState('');
  const [issuedRecoveryCode, setIssuedRecoveryCode] = useState<string | null>(null);
  const [pendingToken, setPendingToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    koraApi
      .getAdminAuthStatus()
      .then((res) => {
        if (!active) return;
        setMode(res.needsInitialSetup ? 'claim' : 'login');
        setEnvPasscodeActive(res.envPasscodeActive);
        setHasRecoveryCode(res.hasRecoveryCode);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to check admin status');
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (token) {
    return <>{children}</>;
  }

  const handleCopyRecovery = async () => {
    if (!issuedRecoveryCode) return;
    try {
      await navigator.clipboard.writeText(issuedRecoveryCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback
    }
  };

  const handleProceedWithPendingToken = () => {
    if (!pendingToken) return;
    setToken(pendingToken);
    setPendingToken(null);
    setIssuedRecoveryCode(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'claim') {
      if (passcode.trim().length < 6) {
        setError('Choose an administrator password of at least 6 characters.');
        return;
      }
      if (passcode !== confirmPasscode) {
        setError('Passwords do not match.');
        return;
      }
      if (recoveryInput.trim() && recoveryInput.trim().length < 6) {
        setError('Custom recovery passcode must be at least 6 characters, or leave blank to auto-generate.');
        return;
      }
    } else if (mode === 'recover') {
      if (!recoveryInput.trim()) {
        setError('Enter your recovery passcode.');
        return;
      }
      if (passcode.trim().length < 6) {
        setError('New password must be at least 6 characters.');
        return;
      }
      if (passcode !== confirmPasscode) {
        setError('New passwords do not match.');
        return;
      }
    } else if (!passcode.trim()) {
      setError('Enter your administrator password.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'claim') {
        const res = await koraApi.claimAdminPasscode(
          passcode,
          recoveryInput.trim() || undefined
        );
        setIssuedRecoveryCode(res.recoveryPasscode);
        setPendingToken(res.token);
        setPasscode('');
        setConfirmPasscode('');
        setRecoveryInput('');
      } else if (mode === 'recover') {
        const res = await koraApi.recoverAdminAccess(recoveryInput.trim(), passcode);
        setIssuedRecoveryCode(res.recoveryPasscode);
        setPendingToken(res.token);
        setPasscode('');
        setConfirmPasscode('');
        setRecoveryInput('');
      } else {
        const res = await koraApi.loginAdmin(passcode);
        setToken(res.token);
        setPasscode('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 sm:p-8 flex flex-col gap-5"
      >
        <div className="flex items-center justify-between border-b border-outline-variant pb-4">
          <Link to="/" aria-label="KORA Storefront">
            <KoraLogo variant="integrated" size="sm" />
          </Link>
          <span className="font-label text-xs font-medium text-secondary">
            Operations Portal
          </span>
        </div>

        {checking ? (
          <div className="py-8 text-center text-sm text-on-surface-variant">
            Verifying administrator access...
          </div>
        ) : issuedRecoveryCode && pendingToken ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-headline text-2xl font-semibold text-on-surface">
                  Save Your Recovery Passcode
                </h1>
                <p className="font-body text-xs text-on-surface-variant mt-1 leading-relaxed">
                  Store this recovery passcode in a safe place. You can use it to reset your
                  administrator password if you ever lose access.
                </p>
              </div>
            </div>

            <div className="bg-surface-container-low border border-outline-variant rounded-xl p-4 flex items-center justify-between gap-3">
              <code className="font-mono text-base font-semibold text-primary tracking-wide select-all">
                {issuedRecoveryCode}
              </code>
              <button
                type="button"
                onClick={handleCopyRecovery}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs font-label font-medium hover:border-primary shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleProceedWithPendingToken}
              className="min-h-[46px] px-5 py-2.5 bg-primary text-on-primary rounded-lg font-label text-sm font-medium hover:bg-success transition-colors"
            >
              Continue to Operations Dashboard
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
                {mode === 'claim' ? (
                  <ShieldCheck className="w-5 h-5" />
                ) : mode === 'recover' ? (
                  <LifeBuoy className="w-5 h-5" />
                ) : (
                  <Lock className="w-5 h-5" />
                )}
              </div>
              <div>
                <h1 className="font-headline text-2xl font-semibold text-on-surface">
                  {mode === 'claim'
                    ? 'Set Administrator Password'
                    : mode === 'recover'
                      ? 'Recover Admin Access'
                      : 'Administrator Sign In'}
                </h1>
                <p className="font-body text-xs text-on-surface-variant mt-1 leading-relaxed">
                  {mode === 'claim'
                    ? 'First-run setup: create your administrator password and optional custom recovery passcode.'
                    : mode === 'recover'
                      ? 'Enter your recovery passcode and choose a new administrator password.'
                      : envPasscodeActive
                        ? 'Enter your configured administrator password to manage orders, menu, and catering.'
                        : 'Sign in with your KORA administrator password to access kitchen operations.'}
                </p>
              </div>
            </div>

            {mode === 'recover' && (
              <div>
                <label htmlFor="admin-recovery-code" className="block font-label text-xs font-medium mb-1.5">
                  Recovery Passcode *
                </label>
                <input
                  id="admin-recovery-code"
                  type="text"
                  value={recoveryInput}
                  onChange={(e) => setRecoveryInput(e.target.value)}
                  placeholder="KORA-XXXX-XXXX-XXXX"
                  className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg font-mono text-sm focus:outline-none focus:border-primary"
                />
              </div>
            )}

            <div>
              <label htmlFor="admin-passcode" className="block font-label text-xs font-medium mb-1.5">
                {mode === 'claim'
                  ? 'Administrator Password (min 6 chars) *'
                  : mode === 'recover'
                    ? 'New Administrator Password (min 6 chars) *'
                    : 'Password *'}
              </label>
              <div className="relative">
                <KeyRound
                  className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="admin-passcode"
                  type="password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            {(mode === 'claim' || mode === 'recover') && (
              <div>
                <label htmlFor="admin-passcode-confirm" className="block font-label text-xs font-medium mb-1.5">
                  Confirm Password *
                </label>
                <input
                  id="admin-passcode-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPasscode}
                  onChange={(e) => setConfirmPasscode(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
                />
              </div>
            )}

            {mode === 'claim' && (
              <div>
                <label htmlFor="admin-custom-recovery" className="block font-label text-xs font-medium mb-1.5">
                  Recovery Passcode (optional, auto-generated if blank)
                </label>
                <input
                  id="admin-custom-recovery"
                  type="text"
                  value={recoveryInput}
                  onChange={(e) => setRecoveryInput(e.target.value)}
                  placeholder="Leave blank to generate a secure recovery key"
                  className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg font-mono text-xs focus:outline-none focus:border-primary"
                />
              </div>
            )}

            {error && (
              <div className="bg-error-container text-on-error-container rounded-xl px-3.5 py-2.5 text-xs">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[46px] px-5 py-2.5 bg-primary text-on-primary rounded-lg font-label text-sm font-medium hover:bg-success disabled:opacity-60 transition-colors"
            >
              {submitting
                ? 'Verifying...'
                : mode === 'claim'
                  ? 'Save Password & Enter Dashboard'
                  : mode === 'recover'
                    ? 'Reset Password & Sign In'
                    : 'Sign In to Dashboard'}
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant/60">
              {mode === 'login' && hasRecoveryCode && (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setPasscode('');
                    setMode('recover');
                  }}
                  className="font-label text-xs font-medium text-secondary hover:underline"
                >
                  Forgot password? Use Recovery Passcode
                </button>
              )}

              {mode === 'recover' && (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setRecoveryInput('');
                    setMode('login');
                  }}
                  className="font-label text-xs font-medium text-primary hover:underline"
                >
                  Back to Password Sign In
                </button>
              )}

              <Link
                to="/"
                className="font-label text-xs text-primary hover:underline ml-auto"
              >
                Return to Storefront
              </Link>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  );
}
