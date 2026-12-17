import { useRef, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { BarChart3, Camera, ChevronRight, Download, ImageUp, MessageCircle, Trash2 } from 'lucide-react';
import { Users, errMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import LanguagePicker from '../components/LanguagePicker';
import InstallButton from '../components/InstallButton';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/Avatar';
import { toJpeg } from '../utils/image';
import RewardDisplay from '../components/RewardDisplay';
import { ConfirmDialog } from '../components/Modal';
import { Field, Input } from '../components/Form';
import { btnOutline, btnPrimary, btnSoft, card, cx, pageMain, textMain, textMuted } from '../utils/ui';

const DELETE_REASONS = ['I don\'t split bills often', 'My friends don\'t use EVENLY', 'I use another app', 'Too many notifications', 'Privacy concerns', 'Something else'];

function downloadBlob(res, fallback) {
  const cd = res.headers['content-disposition'] || '';
  const m = cd.match(/filename="?([^"]+)"?/);
  const url = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = url;
  a.download = m ? m[1] : fallback;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return a.download;
}

/** VIEW 5: Profile – name/photo, UPI ID, language, dark mode, rewards, export, logout, delete */
export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const { isDark, toggleTheme, t } = useSettings();
  const toast = useToast();
  const navigate = useNavigate();
  const { dashboard } = useOutletContext();
  const fileRef = useRef(null);
  const [name, setName] = useState(user.name);
  const [upiId, setUpiId] = useState(user.upiId || '');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [confirmRemovePhoto, setConfirmRemovePhoto] = useState(false);
  const dirty = name.trim() !== (user.name || '') || upiId.trim() !== (user.upiId || '');
  const [exporting, setExporting] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [deleteReason, setDeleteReason] = useState('');
  const [deleteNote, setDeleteNote] = useState('');
  const [deleteSure, setDeleteSure] = useState(false);

  const save = async () => {
    if (!dirty) return;
    const errs = {};
    if (name.trim().length < 2) errs.name = 'Name must be at least 2 characters';
    if (upiId && !/^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/.test(upiId.trim())) errs.upiId = 'Enter a valid UPI ID, e.g. name@okicici';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const r = await Users.update({ name: name.trim(), upiId: upiId.trim() });
      setUser(r.user);
      setName(r.user.name || '');
      setUpiId(r.user.upiId || '');
      toast('Profile & UPI ID saved!');
    } catch (e) {
      toast(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  const onPhoto = async (e) => {
    const picked = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!picked) return;
    setUploading(true);
    try {
      const f = await toJpeg(picked, 800, 0.85); // any camera/gallery photo → small JPEG
      const r = await Users.avatar(f);
      setUser(r.user);
      toast('Profile photo updated');
    } catch (err) {
      toast(errMsg(err));
    } finally {
      setUploading(false);
    }
    return undefined;
  };

  const removePhoto = async () => {
    setUploading(true);
    try {
      const r = await Users.removeAvatar();
      setUser(r.user);
      toast('Profile photo removed');
    } catch (err) {
      toast(errMsg(err));
    } finally {
      setUploading(false);
      setConfirmRemovePhoto(false);
    }
  };

  const exportAs = async (format) => {
    setExporting(format);
    try {
      const res = await Users.exportData(format);
      toast(`Exported ${downloadBlob(res, `EVENLY_Ledger.${format}`)}`);
    } catch (e) {
      toast(errMsg(e));
    } finally {
      setExporting('');
    }
  };

  const doDelete = async () => {
    if (!deleteReason) {
      setDeleteError('Please pick a reason.');
      return;
    }
    if (!deleteSure) {
      setDeleteError('Please tick the box to confirm.');
      return;
    }
    setDeleting(true);
    setDeleteError('');
    try {
      await Users.remove([deleteReason, deleteNote.trim()].filter(Boolean).join(' – '));
      logout();
      navigate('/sign-in', { replace: true });
      toast('Account deleted');
    } catch (e) {
      setDeleteError(errMsg(e));
    } finally {
      setDeleting(false);
    }
  };

  const phone = user.phone ? `+91 ${user.phone.slice(-10, -5)} ${user.phone.slice(-5)}` : user.email || '';

  return (
    <main className={pageMain}>
      <div className={cx(card, 'p-4 flex flex-col gap-4')}>
        <div className="flex items-center gap-4">
          <button type="button" disabled={uploading} onClick={() => fileRef.current.click()} aria-label="Change profile photo" title="Change profile photo" className="relative shrink-0 rounded-full disabled:opacity-60">
            <Avatar user={{ ...user, name: name || user.name }} size="w-16 h-16" />
            <span className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-brand text-white border-2 border-white dark:border-dark-surface-container-lowest flex items-center justify-center">
              <Camera size={14} aria-hidden="true" />
            </span>
          </button>
          <div className="min-w-0 flex-1">
            <h2 className={cx('font-headline text-title-lg font-bold truncate', textMain)}>{user.name}</h2>
            <p className={cx('font-body text-body-sm tabular-nums', textMuted)}>{phone}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5">
              <button type="button" disabled={uploading} onClick={() => fileRef.current.click()} className="min-h-[32px] inline-flex items-center gap-1.5 font-label text-label-md font-bold text-light-primary dark:text-dark-primary disabled:opacity-50">
                <ImageUp size={15} aria-hidden="true" /> {uploading ? t('Saving…') : user.avatarUrl ? t('Change photo') : t('Upload photo')}
              </button>
              {user.avatarUrl && (
                <button type="button" disabled={uploading} onClick={() => setConfirmRemovePhoto(true)} className="min-h-[32px] inline-flex items-center gap-1.5 font-label text-label-md font-bold text-light-error dark:text-dark-error disabled:opacity-50">
                  <Trash2 size={15} aria-hidden="true" /> {t('Remove photo')}
                </button>
              )}
            </div>
          </div>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPhoto} />
        </div>

        <Field label={t('Full Name')} htmlFor="pName" error={errors.name}>
          <Input id="pName" value={name} onChange={(e) => setName(e.target.value)} invalid={!!errors.name} />
        </Field>
        <Field label={t('UPI ID (for receiving settlements)')} htmlFor="pUpi" error={errors.upiId}>
          <Input id="pUpi" value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="name@okicici" className="font-mono text-mono-md" invalid={!!errors.upiId} />
        </Field>
        <div className="flex items-center gap-3">
          <button type="button" disabled={saving || !dirty} onClick={save} className={cx(btnPrimary, 'flex-1 py-2.5 text-label-md')}>{saving ? 'Saving…' : t('Save Profile Changes')}</button>
          {dirty && !saving && (
            <button type="button" onClick={() => { setName(user.name || ''); setUpiId(user.upiId || ''); setErrors({}); }} className={cx(btnSoft, 'px-4 py-2.5 text-label-md')}>{t('Cancel')}</button>
          )}
        </div>
        <p className={cx('font-body text-body-sm -mt-2', dirty ? 'text-pending' : textMuted)} aria-live="polite">{dirty ? t('Unsaved changes') : t('No changes to save')}</p>
      </div>

      <ConfirmDialog
        open={confirmRemovePhoto}
        danger
        title={t('Remove your profile photo?')}
        body={t('Your initials will be shown instead.')}
        confirmLabel={t('Remove')}
        busy={uploading}
        onCancel={() => setConfirmRemovePhoto(false)}
        onConfirm={removePhoto}
      />

      <RewardDisplay coins={dashboard.data ? dashboard.data.coins : 0} />

      {/* Appearance & Language */}
      <div className={cx(card, 'p-4 flex flex-col gap-3')}>
        <label className="min-h-[44px] flex items-center justify-between cursor-pointer">
          <div>
            <p className={cx('font-title text-title-md', textMain)}>{t('Dark Mode')}</p>
            <p className={cx('font-body text-body-sm', textMuted)}>{t('Easier on the eyes at night')}</p>
          </div>
          <input type="checkbox" checked={isDark} onChange={(e) => toggleTheme(e.target.checked)} className="w-5 h-5 rounded text-light-primary focus:ring-light-primary" />
        </label>
        <div className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2">
          <p className={cx('font-title text-title-md', textMain)}>{t('Language')}</p>
          <LanguagePicker />
        </div>
      </div>

      {/* Links & Export */}
      <div className={cx(card, 'overflow-hidden divide-y divide-light-outline-variant dark:divide-dark-outline-variant')}>
        <InstallButton variant="row" />
        <button type="button" onClick={() => navigate('/scoreboard')} className="min-h-[44px] w-full p-4 flex items-center justify-between gap-3 text-left">
          <span className="min-w-0">
            <span className={cx('font-body text-body-md inline-flex items-center gap-2', textMain)}><BarChart3 size={16} aria-hidden="true" /> {t('Scoreboard')}</span>
            <span className={cx('block font-body text-body-sm', textMuted)}>{t('How many people use Evenly, live')}</span>
          </span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
        <button type="button" onClick={() => navigate('/reminders')} className="min-h-[44px] w-full p-4 flex items-center justify-between text-left">
          <span className={cx('font-body text-body-md', textMain)}>{t('Reminder Preferences')}</span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
        <button type="button" onClick={() => navigate('/chats')} className="min-h-[44px] w-full p-4 flex items-center justify-between text-left">
          <span className={cx('font-body text-body-md inline-flex items-center gap-2', textMain)}><MessageCircle size={16} aria-hidden="true" /> {t('Chats')}</span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
        <div className="min-h-[44px] w-full p-4 flex items-center justify-between gap-2">
          <span className={cx('font-body text-body-md', textMain)}>{t('Export Data (CSV / JSON)')}</span>
          <div className="flex gap-2">
            {['csv', 'json'].map((f) => (
              <button key={f} type="button" disabled={!!exporting} onClick={() => exportAs(f)} className={cx(btnSoft, 'px-3 py-1.5 text-label-sm inline-flex items-center gap-1 uppercase')}>
                <Download size={14} aria-hidden="true" /> {exporting === f ? '…' : f}
              </button>
            ))}
          </div>
        </div>
        <button type="button" onClick={() => navigate('/help')} className="min-h-[44px] w-full p-4 flex items-center justify-between text-left">
          <span className={cx('font-body text-body-md', textMain)}>{t('Help & Support')}</span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>

      <button type="button" onClick={() => { logout(); navigate('/sign-in', { replace: true }); }} className={cx(btnOutline, 'w-full py-3 text-label-lg')}>{t('Log Out')}</button>

      {/* Danger zone: kept well away from Log Out so it can't be tapped by mistake */}
      <div className="mt-10 pt-5 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col items-center gap-1.5">
        <p className={cx('font-body text-body-sm text-center', textMuted)}>Leaving EVENLY? Settle all balances first.</p>
        <button type="button" onClick={() => { setDeleteError(''); setDeleteReason(''); setDeleteNote(''); setDeleteSure(false); setConfirmDelete(true); }} className="min-h-[44px] px-3 font-label text-label-md font-bold text-light-error dark:text-dark-error underline underline-offset-4">{t('Delete Account')}</button>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        danger
        title="Delete Account?"
        body="This permanently removes your EVENLY profile. Your past expenses stay in your groups' history (shown as “Deleted user”) so other members' balances remain correct. You must settle all balances first."
        confirmLabel="Delete my account"
        busy={deleting}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={doDelete}
      >
        <p className={cx('font-label text-label-md font-bold', textMain)}>We're sorry to see you go. Why are you leaving?</p>
        <div role="radiogroup" aria-label="Reason for leaving" className="flex flex-wrap gap-2">
          {DELETE_REASONS.map((r) => (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={deleteReason === r}
              onClick={() => { setDeleteReason(r); setDeleteError(''); }}
              className={cx(
                'press min-h-[40px] px-3 py-1.5 rounded-full font-label text-label-sm border',
                deleteReason === r
                  ? 'bg-light-error-container text-light-on-error-container border-light-error/40 dark:bg-dark-error-container dark:text-dark-on-error-container dark:border-dark-error/40 font-bold'
                  : cx('border-light-outline-variant dark:border-dark-outline-variant', textMain)
              )}
            >
              {r}
            </button>
          ))}
        </div>
        {deleteReason === 'Something else' && (
          <textarea value={deleteNote} onChange={(e) => setDeleteNote(e.target.value)} maxLength={200} rows={2} placeholder="Tell us a little more (optional)" className="w-full rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-transparent px-3 py-2 font-body text-body-md" />
        )}
        <label className={cx('flex items-start gap-2.5 font-body text-body-sm cursor-pointer', textMain)}>
          <input type="checkbox" checked={deleteSure} onChange={(e) => { setDeleteSure(e.target.checked); setDeleteError(''); }} className="mt-0.5 h-5 w-5 rounded border-light-outline dark:border-dark-outline text-light-error focus:ring-light-error" />
          <span>I understand my account will be deleted and can't be brought back.</span>
        </label>
        {deleteError && <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error">{deleteError}</p>}
      </ConfirmDialog>
    </main>
  );
}
