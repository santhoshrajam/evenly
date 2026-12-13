import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Wallet } from 'lucide-react';
import { Users, errMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Field, Input } from '../components/Form';
import { ThemeToggle } from '../components/Header';
import { btnPrimary, card, cx, textMain, textMuted } from '../utils/ui';

/** First sign-in: create the user profile (name + optional UPI ID) */
export default function CompleteProfile() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [name, setName] = useState(user.name || '');
  const [upiId, setUpiId] = useState(user.upiId || '');
  const [email, setEmail] = useState(user.email || '');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (name.trim().replace(/\s+/g, ' ').length < 2) errs.name = 'Please enter your full name (at least 2 characters)';
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) errs.email = 'Enter a valid email address, e.g. name@gmail.com';
    if (upiId && !/^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/.test(upiId.trim())) errs.upiId = 'Enter a valid UPI ID, e.g. name@okicici';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const r = await Users.update({ name: name.trim().replace(/\s+/g, ' '), upiId: upiId.trim(), email: email.trim() });
      setUser(r.user);
      navigate((location.state && location.state.from) || '/', { replace: true });
    } catch (err) {
      setErrors({ form: errMsg(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex-1 px-page-margin py-8 flex flex-col gap-8 min-h-screen">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-brand text-white shadow-glow flex items-center justify-center -rotate-6"><Wallet size={20} aria-hidden="true" /></div>
          <p className="font-headline text-title-lg text-brand font-extrabold tracking-tight">EVENLY</p>
        </div>
        <ThemeToggle />
      </div>
      <div className="flex flex-col gap-2">
        <h1 className={cx('font-display text-display-lg-mobile', textMain)}>Create your profile</h1>
        <p className={cx('font-body text-body-md', textMuted)}>Your name is shown to group members. Add your UPI ID so friends can pay you back in one tap.</p>
      </div>
      <form onSubmit={submit} className={cx(card, 'p-5 flex flex-col gap-4')}>
        <Field label="Full Name" htmlFor="cpName" error={errors.name}>
          <Input id="cpName" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="e.g., Arjun Mehta" invalid={!!errors.name} />
        </Field>
        <Field label="Email address (optional)" htmlFor="cpEmail" error={errors.email} hint="Only used for receipts and account recovery.">
          <Input id="cpEmail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="arjun.mehta@gmail.com" invalid={!!errors.email} />
        </Field>
        <Field label="UPI ID (optional)" htmlFor="cpUpi" error={errors.upiId} hint="You can add or change this later in Profile.">
          <Input id="cpUpi" value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="name@okicici" className="font-mono text-mono-md" invalid={!!errors.upiId} />
        </Field>
        {errors.form && <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error">{errors.form}</p>}
        <button type="submit" disabled={busy} className={cx(btnPrimary, 'w-full py-3.5 text-label-lg')}>{busy ? 'Saving…' : 'Continue →'}</button>
        <button type="button" onClick={logout} className={cx('min-h-[44px] font-label text-label-md', textMuted)}>Use a different number</button>
      </form>
    </main>
  );
}
