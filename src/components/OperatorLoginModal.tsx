import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Eye, EyeOff, AlertTriangle, X, ShieldCheck } from 'lucide-react';
import { MagneticButton } from './kinetic/MagneticButton';
import type { AuthenticatedSession, UserRole } from '../types/rivox';

interface OperatorLoginModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (session: AuthenticatedSession) => void;
}

const RBAC_ROLES: Array<{ role: UserRole; access: string }> = [
  { role: 'ADMIN', access: 'Full blueprint editing, failover overrides, logs & studio launch' },
  { role: 'OPERATOR', access: 'Live wall monitoring, hazard lock ack & evacuation routing' },
  { role: 'VIEWER', access: 'Read-only twin status & post-incident search summaries' },
];

export function OperatorLoginModal({ open, onClose, onAuthenticated }: OperatorLoginModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [invalidField, setInvalidField] = useState<'email' | 'password' | 'credentials' | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      setErrorMessage(null);
      setInvalidField(null);
      setVerifying(false);
      dialog.showModal();
      emailInputRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleClose);

    const needsFallback = !('closedBy' in HTMLDialogElement.prototype);
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onPointerDown = (e: PointerEvent) => { pressedOutside = isOutside(e); };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && dialog.open) dialog.close();
      pressedOutside = false;
    };
    if (needsFallback) {
      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      if (needsFallback) {
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      }
    };
  }, [onClose]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (verifying) return;

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      setInvalidField('email');
      setErrorMessage('Enter a valid operator email address (demo: admin@rivox.ai).');
      emailInputRef.current?.focus();
      return;
    }
    if (!password) {
      setInvalidField('password');
      setErrorMessage('Enter your operator passphrase (demo: rivox2026).');
      return;
    }

    setErrorMessage(null);
    setInvalidField(null);
    setVerifying(true);

    window.setTimeout(() => {
      if (normalizedEmail === 'admin@rivox.ai' && password === 'rivox2026') {
        setVerifying(false);
        onAuthenticated({
          email: normalizedEmail,
          role: 'ADMIN',
          name: 'Lead Command Operator',
          authenticatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
      } else {
        setVerifying(false);
        setInvalidField('credentials');
        setErrorMessage(
          'Access denied: invalid credentials. Use admin@rivox.ai / rivox2026 to unlock the sandbox console.'
        );
        emailInputRef.current?.focus();
      }
    }, 560);
  };

  return (
    <dialog
      ref={dialogRef}
      id="operator-login-dialog"
      aria-labelledby="login-dialog-title"
      {...({ closedby: 'any' } as Record<string, string>)}
      className="rivox-dialog"
    >
      <div className="p-7 sm:p-8">
        <div className="flex items-start justify-between gap-4 mb-6 pb-5 hairline-b">
          <div>
            <p className="font-mono-tech text-[10px] tracking-[0.18em] text-[#10b981] uppercase mb-1.5">
              RBAC Operations Gate
            </p>
            <h1 id="login-dialog-title" className="font-display font-bold text-3xl text-[#f4f6fb] tracking-[-0.035em]">
              Operator <span className="font-serif-accent font-normal text-[#38bdf8]">Login</span>
            </h1>
          </div>

          <button
            type="button"
            data-cursor="interact"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close Operator Login dialog"
            className="tap-target w-9 h-9 hairline-t hairline-b hairline-l hairline-r text-[#8994ab] hover:text-[#f4f6fb] hover:border-white/40 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {errorMessage && (
            <div
              id="login-error-banner"
              role="alert"
              className="py-3 px-4 border-l-2 border-[#ff3b30] bg-[#ff3b30]/8 text-xs leading-relaxed flex items-start gap-2.5"
            >
              <AlertTriangle className="w-4 h-4 text-[#ff3b30] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-mono-tech text-[10px] tracking-[0.12em] uppercase text-[#ff6961] font-semibold">
                  Authentication Failed
                </p>
                <p className="mt-0.5 text-[#f4f6fb]">{errorMessage}</p>
              </div>
            </div>
          )}

          <div>
            <label htmlFor="operator-email" className="block font-mono-tech text-[10px] tracking-[0.14em] uppercase text-[#8994ab] mb-1">
              Operator Email
            </label>
            <input
              ref={emailInputRef}
              id="operator-email"
              name="email"
              type="email"
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              required
              autoFocus
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (invalidField === 'email' || invalidField === 'credentials') {
                  setInvalidField(null);
                  setErrorMessage(null);
                }
              }}
              aria-invalid={invalidField === 'email' || invalidField === 'credentials' ? 'true' : undefined}
              aria-describedby={errorMessage ? 'login-error-banner' : 'demo-cred-hint'}
              placeholder="admin@rivox.ai"
              className="swiss-input"
            />
          </div>

          <div>
            <label htmlFor="operator-password" className="block font-mono-tech text-[10px] tracking-[0.14em] uppercase text-[#8994ab] mb-1">
              Passphrase
            </label>
            <div className="relative">
              <input
                id="operator-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                enterKeyHint="done"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (invalidField === 'password' || invalidField === 'credentials') {
                    setInvalidField(null);
                    setErrorMessage(null);
                  }
                }}
                aria-invalid={invalidField === 'password' || invalidField === 'credentials' ? 'true' : undefined}
                aria-describedby={errorMessage ? 'login-error-banner' : 'demo-cred-hint'}
                placeholder="•••••••••"
                className="swiss-input pr-11"
              />
              <button
                type="button"
                data-cursor="interact"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide passphrase' : 'Show passphrase'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="tap-target absolute right-0 top-1/2 -translate-y-1/2 w-10 h-10 text-[#8994ab] hover:text-[#f4f6fb] flex items-center justify-center cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[10px] tracking-[0.06em] text-[#8994ab]">
            <span id="demo-cred-hint">
              Demo ADMIN: <strong className="text-[#f4f6fb]">admin@rivox.ai</strong> / <strong className="text-[#f4f6fb]">rivox2026</strong>
            </span>
            <button
              type="button"
              data-cursor="interact"
              onClick={() => {
                setEmail('admin@rivox.ai');
                setPassword('rivox2026');
                setErrorMessage(null);
                setInvalidField(null);
              }}
              className="text-[#38bdf8] hover:text-[#f4f6fb] underline underline-offset-4 cursor-pointer"
            >
              Autofill
            </button>
          </div>

          <div className="pt-1">
            <MagneticButton
              type="submit"
              disabled={verifying}
              strength={0.18}
              className="tap-target swiss-btn swiss-btn-primary w-full h-12 cursor-pointer disabled:opacity-75 disabled:cursor-wait"
            >
              {verifying ? (
                <>
                  <progress aria-label="Verifying credentials" className="rivox-spinner text-[#05070c]" />
                  <span>Verifying Session…</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Enter Operations Console</span>
                </>
              )}
            </MagneticButton>
          </div>
        </form>

        <div className="mt-7 pt-5 hairline-t">
          <p className="font-mono-tech text-[10px] tracking-[0.16em] uppercase text-[#8994ab] mb-3">
            Role-Based Access Boundaries
          </p>
          <ul className="divide-y divide-white/10 text-xs">
            {RBAC_ROLES.map((item) => (
              <li key={item.role} className="py-2 flex items-start gap-3">
                <span
                  className={`font-mono-tech text-[9px] tracking-[0.14em] uppercase shrink-0 mt-0.5 w-16 ${
                    item.role === 'ADMIN'
                      ? 'text-[#10b981]'
                      : item.role === 'OPERATOR'
                        ? 'text-[#38bdf8]'
                        : 'text-[#8994ab]'
                  }`}
                >
                  {item.role}
                </span>
                <span className="text-[#9eaac0] leading-snug">{item.access}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </dialog>
  );
}
