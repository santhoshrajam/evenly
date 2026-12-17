import { greeting } from '../utils/greeting';
import { playSplash } from '../utils/splash';
import { FriendsHero, FriendsRow } from '../components/Friends';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Phone, ShieldCheck, User as UserIcon, KeyRound } from 'lucide-react';
import { Auth, Users, errCode, errDetails, errMsg, tokenStore } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { useCountdown } from '../hooks/useCountdown';
import { ThemeToggle } from '../components/Header';
import InstallButton from '../components/InstallButton';
import Logo from '../components/Logo';
import LanguagePicker from '../components/LanguagePicker';
import { btnOutline, btnPrimary, card, cx, textError, textMain, textMuted, label as labelCls } from '../utils/ui';
import { phone10 } from '../utils/phone';

/** "098400 44896", "+91 98400 44896", "919840044896" → "9840044896" */
const tenDigits = (v) => String(v || '').replace(/\D/g, '').replace(/^(?:91|0)(?=\d{10}$)/, '');

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
    return undefined;
  });
}

/** Sign up (name + mobile + optional email) or Log in (mobile) → OTP on the mobile number → in.
 *  Sign up is shown first; /log-in (or /sign-in?mode=login) opens the Log in tab. */
export default function SignIn() {
  const { login } = useAuth();
  const { t } = useSettings();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState(() => (location.pathname === '/log-in' || new URLSearchParams(location.search).get('mode') === 'login' ? 'login' : 'signup'));
  const [providers, setProviders] = useState(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [otpLen, setOtpLen] = useState(4);
  const [otp, setOtp] = useState(['', '', '', '']);
  const [sent, setSent] = useState(false);
  const [devOtp, setDevOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fieldErr, setFieldErr] = useState({});
  const [left, startTimer] = useCountdown();
  const boxes = useRef([]);
  const googleBtn = useRef(null);

  const goNext = (u) => {
    const first = (u.name || '').split(' ')[0];
    playSplash(first ? `${t(greeting().text)}, ${first}` : 'evenly');
    const from = location.state && location.state.from;
    navigate(u.name ? from || '/' : '/complete-profile', { replace: true, state: { from } });
  };

  /** Verified. For sign-up, save the name and email first (never overwriting what an existing account has), then log in. */
  const finish = async (payload) => {
    let u = payload.user;
    const cleanName = name.trim().replace(/\s+/g, ' ');
    if (mode === 'signup') {
      const patch = {};
      if (!u.name && cleanName) patch.name = cleanName;
      if (!u.email && email.trim()) patch.email = email.trim();
      if (u.name) toast(`Welcome back, ${u.name.split(' ')[0]}! This number already had an account.`);
      if (Object.keys(patch).length) {
        tokenStore.set(payload.token); // the profile call needs the new session
        try {
          u = (await Users.update(patch)).user;
        } catch (e) {
          toast(errMsg(e));
        }
      }
    }
    login({ ...payload, user: u });
    goNext(u);
  };

  useEffect(() => {
    Auth.providers().then((p) => {
      setProviders(p);
      setOtpLen(p.otp.length);
      setOtp(Array(p.otp.length).fill(''));
    }).catch(() => setProviders({ otp: { length: 4 } }));
  }, []);

  // Google Identity Services button (only when GOOGLE_CLIENT_ID is configured on the server)
  useEffect(() => {
    if (!providers || !providers.google || !googleBtn.current) return;
    loadScript('https://accounts.google.com/gsi/client')
      .then(() => {
        window.google.accounts.id.initialize({
          client_id: providers.google.clientId,
          callback: (res) => Auth.google(res.credential).then((p) => { login(p); goNext(p.user); }).catch((e) => toast(errMsg(e))),
        });
        window.google.accounts.id.renderButton(googleBtn.current, { theme: 'outline', size: 'large', shape: 'pill', width: 300, text: 'continue_with' });
      })
      .catch(() => toast('Could not load Google sign-in'));
  }, [providers]); // eslint-disable-line react-hooks/exhaustive-deps

  const signInWithApple = async () => {
    try {
      await loadScript('https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js');
      window.AppleID.auth.init({ clientId: providers.apple.clientId, scope: 'name email', redirectURI: window.location.origin, usePopup: true });
      const data = await window.AppleID.auth.signIn();
      const nm = data.user && data.user.name ? `${data.user.name.firstName || ''} ${data.user.name.lastName || ''}`.trim() : undefined;
      const p = await Auth.apple(data.authorization.id_token, nm);
      login(p);
      goNext(p.user);
    } catch (e) {
      if (e && e.error === 'popup_closed_by_user') return;
      toast(errMsg(e, 'Apple sign-in failed'));
    }
  };

  const switchMode = (m) => {
    setMode(m);
    setSent(false);
    setError('');
    setFieldErr({});
    setOtp(Array(otpLen).fill(''));
  };

  /** Wrong tab for this number: move to the right one, keep the number, and say why. */
  const wrongTab = (e) => {
    const c = errCode(e);
    if (c !== 'NO_ACCOUNT' && c !== 'ACCOUNT_EXISTS') return false;
    switchMode(c === 'NO_ACCOUNT' ? 'signup' : 'login');
    setDevOtp('');
    setFieldErr({ phone: t(c === 'NO_ACCOUNT' ? 'No account with this number. Please sign up first.' : 'This number already has an account. Please log in.') });
    return true;
  };

  const sendOtp = async () => {
    setError('');
    const errs = {};
    const digits = tenDigits(phone);
    if (mode === 'signup' && name.trim().replace(/\s+/g, ' ').length < 2) errs.name = 'Please enter your full name (at least 2 characters)';
    if (!/^[6-9]\d{9}$/.test(digits)) errs.phone = 'Enter a valid 10-digit mobile number';
    if (mode === 'signup' && email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) errs.email = 'Enter a valid email address, e.g. name@gmail.com';
    setFieldErr(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const r = await Auth.requestOtp(digits, mode);
      setSent(true);
      setOtpLen(r.length);
      setOtp(Array(r.length).fill(''));
      setDevOtp(r.devOtp || '');
      startTimer(r.resendIn);
      toast(`OTP sent to +91 ${digits.slice(0, 5)} ${digits.slice(5)}`);
      setTimeout(() => boxes.current[0] && boxes.current[0].focus(), 50);
    } catch (e) {
      if (wrongTab(e)) return;
      if (errCode(e) === 'OTP_COOLDOWN') {
        setSent(true);
        startTimer((errDetails(e) || {}).retryAfter || 30);
      }
      setFieldErr({ phone: errMsg(e) });
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    const code = otp.join('');
    if (code.length !== otpLen) {
      setError(`Enter the ${otpLen}-digit OTP`);
      return;
    }
    setBusy(true);
    setError('');
    try {
      await finish(await Auth.verifyOtp(tenDigits(phone), code, mode));
    } catch (e) {
      if (wrongTab(e)) return;
      setError(errMsg(e));
      if (['OTP_EXPIRED', 'OTP_LOCKED'].includes(errCode(e))) setOtp(Array(otpLen).fill(''));
    } finally {
      setBusy(false);
    }
  };

  const setDigit = (i, v) => {
    const clean = v.replace(/\D/g, '');
    if (clean.length > 1) {
      const next = Array(otpLen).fill('').map((_, k) => clean[k] || '');
      setOtp(next);
      boxes.current[Math.min(clean.length, otpLen) - 1]?.focus();
      return;
    }
    const next = [...otp];
    next[i] = clean;
    setOtp(next);
    setError('');
    if (clean && i < otpLen - 1) boxes.current[i + 1].focus();
  };

  const signup = mode === 'signup';
  const fieldBox = 'min-h-[48px] flex items-center gap-2.5 rounded-xl bg-white dark:bg-dark-surface-container-low border px-3.5 focus-within:border-light-primary dark:focus-within:border-dark-primary focus-within:ring-2 focus-within:ring-light-primary/20';
  const fieldInput = cx('flex-1 min-w-0 bg-transparent border-0 p-0 py-3 focus:ring-0 focus:outline-none focus-visible:outline-none font-body text-body-lg', textMain);
  const boxBorder = (k) => (fieldErr[k] ? 'border-light-error dark:border-dark-error' : 'border-light-outline-variant dark:border-dark-outline-variant');
  const tab = (on) => cx('press min-h-[44px] rounded-full font-label text-label-lg font-bold', on ? 'bg-white text-light-on-surface shadow-soft dark:bg-dark-surface-container-high dark:text-dark-on-surface' : cx(textMuted, 'hover:text-light-on-surface dark:hover:text-dark-on-surface'));
  const social = providers && (providers.google || providers.apple);

  return (
    <main className="flex-1 min-h-screen w-full grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] overflow-x-hidden">
      {/* Laptop: brand panel on the left */}
      <section className="hidden lg:flex flex-col justify-between bg-hero text-white px-12 xl:px-16 py-10 gap-8">
        <Link to="/" aria-label="Evenly home" className="self-start rounded-xl"><Logo size={40} light /></Link>
        <div className="flex-1 flex flex-col justify-center gap-8 w-full max-w-xl mx-auto">
          <h2 className="font-display text-[34px] xl:text-[42px] leading-[1.15] font-bold text-balance">{t('Split bills. We remind your friends, not you.')}</h2>
          <FriendsHero t={t} className="w-full h-auto max-h-hero" />
        </div>
        <p className="font-body text-body-sm text-white/60">© Evenly</p>
      </section>

      <div className="min-w-0 px-5 sm:px-page-margin py-5 flex flex-col gap-5 min-h-screen">
      <div className="flex items-center justify-between w-full max-w-md lg:max-w-[480px] mx-auto">
        <Link to="/" aria-label="Evenly home" className="lg:invisible rounded-xl"><Logo size={38} /></Link>
        <div className="flex items-center gap-1.5">
          <LanguagePicker compact />
          <ThemeToggle />
        </div>
      </div>

      <div className="flex flex-col gap-5 w-full max-w-md lg:max-w-[480px] mx-auto lg:my-auto">
        <div className="lg:hidden flex flex-col gap-1">
          <FriendsRow className="w-full max-w-[340px] h-auto mx-auto" />
          <h2 className={cx('font-headline text-[24px] leading-tight font-bold text-center text-balance pt-2', textMain)}>{t('Split bills. We remind your friends, not you.')}</h2>
        </div>

        <div role="tablist" aria-label="Sign up or log in" className="grid grid-cols-2 gap-1 p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container">
          <button type="button" role="tab" aria-selected={signup} onClick={() => switchMode('signup')} className={tab(signup)}>Sign up</button>
          <button type="button" role="tab" aria-selected={!signup} onClick={() => switchMode('login')} className={tab(!signup)}>Log in</button>
        </div>

        <form className={cx(card, 'p-5 sm:p-6 flex flex-col gap-4')} onSubmit={(e) => { e.preventDefault(); if (sent) verify(); else sendOtp(); }} noValidate>
          <div className="text-center flex flex-col gap-1">
            <h1 className={cx('font-headline text-headline-md font-bold', textMain)}>{signup ? 'Create your account' : 'Welcome back'}</h1>
            <p className={cx('font-body text-body-md', textMuted)}>{signup ? 'Fill in your details to start splitting bills.' : 'Log in with your mobile number.'}</p>
          </div>

          {social && !sent && (
            <>
              <div className="flex flex-col items-center gap-2.5">
                {providers.apple && <button type="button" onClick={signInWithApple} className={cx(btnOutline, 'w-full py-2.5 text-label-lg')}>Continue with Apple</button>}
                {providers.google && <div ref={googleBtn} className="min-h-[44px]" />}
              </div>
              <div className={cx('flex items-center gap-3 font-body text-body-sm', textMuted)}><span className="flex-1 h-px bg-light-outline-variant dark:bg-dark-outline-variant" />or<span className="flex-1 h-px bg-light-outline-variant dark:bg-dark-outline-variant" /></div>
            </>
          )}

          {signup && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="suName" className={cx(labelCls, 'text-label-lg')}>Full name</label>
              <div className={cx(fieldBox, boxBorder('name'))}>
                <UserIcon size={18} className={textMuted} aria-hidden="true" />
                <input id="suName" value={name} disabled={sent} onChange={(e) => { setName(e.target.value); setFieldErr({ ...fieldErr, name: '' }); }} autoComplete="name" placeholder="e.g., Arjun Mehta" maxLength={60} aria-invalid={!!fieldErr.name} className={fieldInput} />
              </div>
              {fieldErr.name ? <p role="alert" className={cx('font-body text-body-sm', textError)}>{fieldErr.name}</p> : <p className={cx('font-body text-body-sm', textMuted)}>Use your first and last name, as your friends know you.</p>}
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="signPhone" className={cx(labelCls, 'text-label-lg')}>{t('Mobile Number')}</label>
            <div className={cx(fieldBox, boxBorder('phone'))}>
              <Phone size={18} className={textMuted} aria-hidden="true" />
              <span className={cx('font-label text-label-lg font-bold', textMain)}>+91</span>
              <input
                id="signPhone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={11}
                value={phone}
                disabled={sent}
                onChange={(e) => { setPhone(phone10(e.target.value)); setFieldErr({ ...fieldErr, phone: '' }); }}
                onBlur={() => { const d = tenDigits(phone); if (d.length === 10) setPhone(`${d.slice(0, 5)} ${d.slice(5)}`); }}
                placeholder="98765 43210"
                aria-invalid={!!fieldErr.phone}
                className={cx(fieldInput, 'tracking-wide')}
              />
              {sent && <button type="button" onClick={() => { setSent(false); setOtp(Array(otpLen).fill('')); setDevOtp(''); }} className="font-label text-label-md font-bold text-light-primary dark:text-dark-primary min-h-[44px] px-1">Change</button>}
            </div>
            {fieldErr.phone && <p role="alert" className={cx('font-body text-body-sm', textError)}>{fieldErr.phone}</p>}
          </div>

          {signup && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="suEmail" className={cx(labelCls, 'text-label-lg')}>Email address <span className={cx('font-normal', textMuted)}>(optional)</span></label>
              <div className={cx(fieldBox, boxBorder('email'))}>
                <Mail size={18} className={textMuted} aria-hidden="true" />
                <input id="suEmail" type="email" inputMode="email" value={email} disabled={sent} onChange={(e) => { setEmail(e.target.value); setFieldErr({ ...fieldErr, email: '' }); }} autoComplete="email" placeholder="arjun.mehta@gmail.com" maxLength={254} aria-invalid={!!fieldErr.email} className={fieldInput} />
              </div>
              {fieldErr.email && <p role="alert" className={cx('font-body text-body-sm', textError)}>{fieldErr.email}</p>}
            </div>
          )}

          {sent && (
            <div className="flex flex-col gap-2 animate-pop-in">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="otp0" className={cx(labelCls, 'text-label-lg')}>Enter the {otpLen}-digit OTP sent to your mobile</label>
                <button type="button" disabled={left > 0 || busy} onClick={sendOtp} className="min-h-[44px] px-1 font-label text-label-sm font-bold text-light-primary dark:text-dark-primary disabled:text-light-on-surface-variant dark:disabled:text-dark-on-surface-variant shrink-0">
                  {left > 0 ? `Resend in ${left}s` : 'Resend OTP'}
                </button>
              </div>
              <div className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(${otpLen}, minmax(0, 1fr))` }}>
                {otp.map((v, i) => (
                  <input
                    key={i}
                    id={`otp${i}`}
                    ref={(el) => { boxes.current[i] = el; }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={i === 0 ? 'one-time-code' : 'off'}
                    maxLength={i === 0 ? otpLen : 1}
                    value={v}
                    aria-label={`OTP digit ${i + 1}`}
                    onChange={(e) => setDigit(i, e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Backspace' && !otp[i] && i > 0) boxes.current[i - 1].focus(); }}
                    className={cx('min-h-[52px] w-full text-center py-2.5 rounded-xl border-2 bg-white dark:bg-dark-surface-container-low font-title text-headline-md tabular-nums', textMain, error ? 'border-light-error dark:border-dark-error' : v ? 'border-light-primary dark:border-dark-primary' : 'border-light-outline-variant dark:border-dark-outline-variant')}
                  />
                ))}
              </div>
              {error && <p role="alert" className={cx('font-body text-body-sm', textError)}>{error}</p>}
              {devOtp && (
                <div className="glass-card rounded-2xl px-4 py-3 flex items-center gap-3" role="status">
                  <span className="w-10 h-10 rounded-xl bg-brand-soft text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0"><KeyRound size={18} aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1">
                    <span className={cx('block font-label text-label-sm uppercase tracking-[0.14em]', textMuted)}>{t('Demo code')}</span>
                    <span className="block font-mono text-[22px] leading-7 font-bold tracking-[0.35em] text-light-primary dark:text-dark-primary">{devOtp}</span>
                    <span className={cx('block font-body text-body-sm', textMuted)}>{t('Prototype mode – in the real app this comes by SMS.')}</span>
                  </span>
                </div>
              )}
            </div>
          )}

          <button type="submit" disabled={busy} className={cx(btnPrimary, 'w-full py-3.5 text-title-md')}>
            {busy ? (sent ? 'Verifying…' : 'Sending OTP…') : sent ? (signup ? 'Verify & create account →' : t('Verify & Continue →')) : signup ? 'Continue →' : t('Send OTP')}
          </button>
        </form>

        <p className={cx('short-hide text-center font-body text-body-md', textMuted)}>
          {signup ? 'Already have an account? ' : 'New to EVENLY? '}
          <button type="button" onClick={() => switchMode(signup ? 'login' : 'signup')} className="min-h-[44px] font-label text-label-lg font-bold text-light-primary dark:text-dark-primary hover:underline">{signup ? 'Log in' : 'Sign up'}</button>
        </p>

        <div className="very-short-hide"><InstallButton variant="card" /></div>
      </div>

      <p className={cx('text-center font-body text-body-sm mt-auto short-hide inline-flex items-center justify-center gap-1.5', textMuted)}><ShieldCheck size={14} aria-hidden="true" /> Email is optional. If you add it, we only use it for receipts &amp; account recovery.</p>
      </div>
    </main>
  );
}
