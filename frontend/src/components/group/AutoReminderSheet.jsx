import { useEffect, useState } from 'react';
import { BellRing, ChevronRight } from 'lucide-react';
import { Groups, errMsg } from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { Field, Select } from '../Form';
import Modal from '../Modal';
import { btnPrimary, btnSoft, card, cx, label, segActive, segIdle, textMain, textMuted } from '../../utils/ui';

/** "Evenly reminds them, not you": one switch per group. Set by the person who is owed money, for their own dues only. */
export default function AutoReminderCard({ groupId }) {
  const { t } = useSettings();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(false);
  const [rule, setRule] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    Groups.autoReminder(groupId).then((r) => { if (live) { setData(r); setRule(r.rule); } }).catch(() => {});
    return () => { live = false; };
  }, [groupId]);
  if (!data) return null;

  const save = async (enabled) => {
    setBusy(true);
    setError('');
    try {
      const r = await Groups.saveAutoReminder(groupId, { ...rule, enabled });
      setData({ ...data, ...r });
      setRule(r.rule);
      setOpen(false);
      toast(enabled ? 'Evenly will do the reminding' : 'Auto-reminders are off');
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  const on = data.rule.enabled;
  const tone = rule.tone === 'firm' ? 'firm' : 'friendly';

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={cx(card, 'press min-h-[44px] p-4 flex items-center gap-3 text-left')}>
        <span className="w-11 h-11 rounded-xl bg-brand-soft text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0"><BellRing size={20} aria-hidden="true" /></span>
        <span className="min-w-0 flex-1">
          <span className={cx('block font-title text-title-md', textMain)}>{t('Auto-reminders')}: {on ? t('On') : t('Off')}</span>
          <span className={cx('block font-body text-body-sm', textMuted)}>{on ? t('Evenly privately reminds anyone who owes you here.') : t('Let Evenly ask, so you don’t have to.')}</span>
        </span>
        <ChevronRight size={18} className={textMuted} aria-hidden="true" />
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title={t('Auto-reminders')}>
        <Field label={t('First reminder, if not paid after')} htmlFor="arAfter">
          <Select id="arAfter" value={rule.afterDays} onChange={(e) => setRule({ ...rule, afterDays: Number(e.target.value) })}>
            {[...new Set([1, 2, 3, 5, 7, 14, rule.afterDays])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>{n === 1 ? t('1 day') : `${n} ${t('days')}`}</option>)}
          </Select>
        </Field>
        <Field label={t('Then repeat')} htmlFor="arFreq">
          <Select id="arFreq" value={rule.frequency} onChange={(e) => setRule({ ...rule, frequency: e.target.value })}>
            <option value="every_2_days">{t('Every 2 days')}</option><option value="daily">{t('Daily')}</option><option value="weekly">{t('Weekly')}</option>
          </Select>
        </Field>
        <Field label={t('Stop after')} htmlFor="arMax">
          <Select id="arMax" value={rule.maxReminders} onChange={(e) => setRule({ ...rule, maxReminders: Number(e.target.value) })}>
            {[1, 2, 3].map((n) => <option key={n} value={n}>{n === 1 ? t('1 reminder') : `${n} ${t('reminders')}`}</option>)}
          </Select>
        </Field>
        <div className="flex flex-col gap-1.5">
          <span className={label}>{t('Message Tone')}</span>
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low" role="radiogroup">
            {[['friendly', 'Friendly'], ['firm', 'Firm']].map(([k, l]) => (
              <button key={k} type="button" role="radio" aria-checked={tone === k} onClick={() => setRule({ ...rule, tone: k })} className={cx(tone === k ? segActive : segIdle, 'text-label-md')}>{t(l)}</button>
            ))}
          </div>
        </div>
        <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low p-3.5 flex flex-col gap-1">
          <span className={cx('font-label text-label-sm', textMuted)}>{t('Message Preview')}</span>
          <p className={cx('font-body text-body-sm', textMain)}>“{data.previews[tone].body}”</p>
        </div>
        <p className={cx('font-body text-body-sm', textMuted)}>{t('Only the friend who owes you sees it, inside Evenly. Never in the group, never between 9 pm and 9 am. It stops once they pay.')}</p>
        {error && <p role="alert" className="font-body text-body-sm text-light-error dark:text-dark-error">{error}</p>}
        <div className="flex gap-2">
          {on && <button type="button" disabled={busy} onClick={() => save(false)} className={cx(btnSoft, 'flex-1 py-2.5 text-label-md')}>{t('Turn off')}</button>}
          <button type="button" disabled={busy} onClick={() => save(true)} className={cx(btnPrimary, 'flex-1 py-2.5 text-label-md')}>{on ? t('Save') : t('Turn on')}</button>
        </div>
      </Modal>
    </>
  );
}
