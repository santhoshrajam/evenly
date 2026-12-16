import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Lock, ScanLine, Sparkles } from 'lucide-react';
import { Expenses, Groups, Ocr, errCode, errMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { usePageMeta } from '../context/PageContext';
import { useRealtime } from '../context/RealtimeContext';
import { Field, Input, Select } from '../components/Form';
import NotesInput from '../components/NotesInput';
import AttachmentPicker from '../components/AttachmentPicker';
import { ConfirmDialog } from '../components/Modal';
import { EmptyState, ErrorState, PageLoader, Spinner } from '../components/StateViews';
import { CATEGORIES } from '../utils/constants';
import { defaultValues, previewSplit } from '../utils/splits';
import { sharesFromBill } from '../utils/bill';
import { inrShow as inr, paiseToInput, tryPaise } from '../utils/money';
import { todayISO, toISODate } from '../utils/date';
import { btnPrimary, btnSecondary, btnSoft, card, cardVariant, cx, pageMain, segActive, segIdle, textError, textMain, textMuted } from '../utils/ui';
import { toJpeg } from '../utils/image';

const MODES = [['equal', 'Equal'], ['exact', 'Exact'], ['percent', 'Percent'], ['shares', 'Shares']];
const UNIT = { equal: '₹', exact: '₹', percent: '%', shares: 'x' };

/** TASK VIEW 6: Add / Edit Expense */
export default function AddExpense() {
  const { id: editId } = useParams();
  const isEdit = !!editId;
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useSettings();
  const toast = useToast();
  const { bump } = useRealtime();
  usePageMeta(isEdit ? 'Edit Expense' : t('Add Expense'), isEdit ? 'Host only · changes are audited' : 'Split fairly');

  const [groups, setGroups] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [groupId, setGroupId] = useState(params.get('group') || '');
  const [group, setGroup] = useState(null);
  const [original, setOriginal] = useState(null);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState(user.id);
  const [date, setDate] = useState(todayISO());
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [notes, setNotes] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [mode, setMode] = useState('equal');
  const [selected, setSelected] = useState({});
  const [values, setValues] = useState({});
  const [files, setFiles] = useState([]);
  const [existing, setExisting] = useState([]);
  const [removeIds, setRemoveIds] = useState([]);
  const [source, setSource] = useState('manual');

  const [ocrAvailable, setOcrAvailable] = useState(true);
  const [aiOn, setAiOn] = useState(false);
  const [sentence, setSentence] = useState('');
  const [aiBill, setAiBill] = useState(null); // what the AI read, waiting for the person to check it
  const [scanning, setScanning] = useState(false);
  const [review, setReview] = useState(null);
  const scanRef = useRef(null);
  const scanBtnRef = useRef(null);

  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [needsCorrection, setNeedsCorrection] = useState(false);
  const [correctionReason, setCorrectionReason] = useState('');
  const prefilled = useRef(false);

  // Load groups (and the expense when editing)
  useEffect(() => {
    Ocr.status().then((s) => { setOcrAvailable(s.available || s.ai); setAiOn(!!s.ai); }).catch(() => setOcrAvailable(false));
    (async () => {
      try {
        const g = await Groups.list();
        setGroups(g.groups);
        if (isEdit) {
          const { expense } = await Expenses.get(editId, true);
          setOriginal(expense);
          setGroupId(expense.groupId);
        } else if (!groupId && g.groups[0]) setGroupId(g.groups[0].id);
      } catch (e) {
        setLoadError(errMsg(e));
      }
    })();
    if (params.get('scan')) setTimeout(() => scanBtnRef.current && scanBtnRef.current.focus(), 300);
  }, [editId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load members of the selected group: Group → Paid By options + member checklist
  useEffect(() => {
    if (!groupId) return;
    setGroup(null);
    Groups.get(groupId)
      .then((g) => {
        setGroup(g);
        if (isEdit && original && !prefilled.current) {
          prefilled.current = true;
          setTitle(original.title);
          setAmount(paiseToInput(original.amountPaise));
          setPaidBy(original.paidBy.id);
          setDate(toISODate(original.date));
          setCategory(original.category);
          setNotes(original.notes);
          setIsPrivate(original.isPrivate);
          setMode(original.splitMode);
          setExisting(original.attachments);
          const sel = {};
          const val = {};
          g.members.forEach((m) => { sel[m.id] = false; });
          original.participants.forEach((p) => {
            sel[p.user.id] = true;
            if (original.splitMode === 'exact') val[p.user.id] = paiseToInput(p.amountPaise);
            else if (original.splitMode === 'percent') val[p.user.id] = Number(p.inputValue).toFixed(2);
            else if (original.splitMode === 'shares') val[p.user.id] = String(p.inputValue);
          });
          setSelected(sel);
          setValues(val);
        } else if (!isEdit) {
          const sel = {};
          g.members.forEach((m) => { sel[m.id] = true; });
          setSelected(sel);
          setPaidBy(g.members.some((m) => m.id === user.id) ? user.id : g.members[0].id);
          resetValues(mode, sel, tryPaise(amount) || 0, g.members);
        }
      })
      .catch((e) => setLoadError(errMsg(e)));
  }, [groupId, original]); // eslint-disable-line react-hooks/exhaustive-deps

  const members = group ? group.members : [];
  const activeIds = members.filter((m) => selected[m.id]).map((m) => m.id);
  const totalPaise = tryPaise(amount) || 0;

  function resetValues(m, sel = selected, total = totalPaise, list = members) {
    const ids = list.filter((x) => sel[x.id]).map((x) => x.id);
    const defs = defaultValues(m, total, ids.length);
    const next = {};
    ids.forEach((id, i) => { next[id] = defs[i]; });
    setValues(next);
  }

  const preview = useMemo(() => previewSplit(totalPaise, mode, activeIds.map((id) => values[id] ?? '')), [totalPaise, mode, activeIds.join(','), values]); // eslint-disable-line react-hooks/exhaustive-deps
  const amountFor = (id) => {
    const i = activeIds.indexOf(id);
    return i >= 0 ? preview.amounts[i] || 0 : 0;
  };

  const changeMode = (m) => { setMode(m); resetValues(m); };
  const toggleMember = (id) => {
    const sel = { ...selected, [id]: !selected[id] };
    setSelected(sel);
    resetValues(mode, sel);
  };
  const toggleAll = (everyone) => {
    const sel = Object.fromEntries(members.map((m) => [m.id, everyone || !!m.isYou]));
    setSelected(sel);
    resetValues(mode, sel);
  };
  const changeAmount = (v) => {
    setAmount(v);
    if (mode === 'exact' || mode === 'equal') resetValues(mode, selected, tryPaise(v) || 0);
  };

  // ── Evenly Smart: scan → review → apply ──
  const onScanFile = async (e) => {
    const picked = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!picked) return;
    let f;
    try {
      f = await toJpeg(picked, 1800, 0.9); // keep enough detail for reading the bill
    } catch (err) {
      toast(err.message || 'Choose a JPG or PNG photo of the bill');
      return;
    }
    if (!ocrAvailable) {
      setFiles((x) => [...x, f].slice(0, 5));
      toast('Photo attached. Receipt scanning is not configured on this server – please fill in the details.');
      return;
    }
    if (aiOn) {
      await readWithAi(f);
      return;
    }
    setScanning(true);
    try {
      const r = await Ocr.scan(f);
      setReview({ ...r, file: f });
    } catch (err) {
      if (errCode(err) === 'OCR_NOT_CONFIGURED') setOcrAvailable(false);
      setFiles((x) => [...x, f].slice(0, 5));
      toast(`${errMsg(err)} The photo was attached instead.`);
    } finally {
      setScanning(false);
    }
  };

  // ── AI bill reader: photo and/or a sentence → items → the person checks → shares (worked out here, not by the AI) ──
  const readWithAi = async (file) => {
    setScanning(true);
    setAiBill(null); // never leave the last bill on screen while reading, or failing to read, a new one
    try {
      const r = await Ocr.ai(groupId, sentence.trim(), file);
      if (!r.totalPaise) {
        if (file) setFiles((x) => [...x, file].slice(0, 5));
        toast(r.unsure || 'No amount found. Please fill in the bill by hand.');
        return;
      }
      setAiBill({ ...r, file: file || null });
    } catch (err) {
      if (file) setFiles((x) => [...x, file].slice(0, 5));
      toast(`${errMsg(err)}${file ? ' The photo was attached.' : ''}`);
    } finally {
      setScanning(false);
    }
  };
  const toggleEater = (i, id) => setAiBill((b) => ({
    ...b,
    items: b.items.map((it, k) => {
      if (k !== i) return it;
      const now = it.userIds.length ? it.userIds : members.map((m) => m.id); // nobody named = everyone
      const next = now.includes(id) ? now.filter((x) => x !== id) : [...now, id];
      return next.length ? { ...it, userIds: next.length === members.length ? [] : next } : it; // somebody must have had it
    }),
  }));
  const aiShares = aiBill ? sharesFromBill(aiBill, members.map((m) => m.id)) : {};
  const applyAi = () => {
    const ids = Object.keys(aiShares);
    const sel = {};
    members.forEach((m) => { sel[m.id] = ids.includes(m.id); });
    setSelected(sel);
    setMode('exact');
    setAmount(paiseToInput(aiBill.totalPaise));
    setValues(Object.fromEntries(ids.map((id) => [id, paiseToInput(aiShares[id])])));
    if (aiBill.merchant) setTitle(aiBill.merchant);
    if (aiBill.category) setCategory(aiBill.category);
    if (aiBill.date && aiBill.date <= todayISO()) setDate(aiBill.date);
    if (!notes.trim()) setNotes((sentence.trim() || aiBill.items.map((it) => it.name).join(', ')).slice(0, 200));
    if (aiBill.file) setFiles((x) => (x.includes(aiBill.file) ? x : [...x, aiBill.file].slice(0, 5)));
    setSource('ocr');
    setAiBill(null);
    toast('Filled in. Check it, then save.');
  };

  const applyScan = () => {
    if (review.merchant) setTitle(review.merchant);
    if (review.amount && tryPaise(review.amount)) changeAmount(review.amount);
    if (review.date) setDate(review.date);
    setFiles((x) => (x.includes(review.file) ? x : [...x, review.file].slice(0, 5)));
    setSource('ocr');
    setReview(null);
    toast('Applied extracted details');
  };

  // ── Save ──
  const titleError = submitted && !title.trim() ? 'Expense title is required' : '';
  const notesError = submitted && notes.trim().length < 2 ? 'Notes are required (at least 2 characters)' : '';
  const amountError = submitted && !totalPaise ? 'Enter an amount greater than 0' : '';

  const payload = () => ({
    groupId,
    title: title.trim(),
    amount,
    paidBy,
    date,
    category,
    notes: notes.trim(),
    splitMode: mode,
    participants: activeIds.map((id) => ({ userId: id, ...(mode === 'equal' ? {} : { value: values[id] }) })),
    isPrivate,
    source,
    removeAttachmentIds: removeIds,
  });

  const save = async () => {
    setSubmitted(true);
    setSaveError('');
    if (!title.trim() || notes.trim().length < 2 || !totalPaise || !preview.valid) return;
    setSaving(true);
    try {
      if (isEdit) {
        await Expenses.update(editId, payload(), files);
        toast('Expense updated');
        bump();
        navigate(`/expenses/${editId}`, { replace: true });
      } else {
        const r = await Expenses.create(payload(), files);
        toast(r.reward ? `Saved "${title.trim()}"! +${r.reward.coins} coins earned` : `Saved "${title.trim()}"!`);
        bump();
        // Back to the group the bill belongs to, where the new expense now shows in the timeline
        navigate(groupId ? `/groups/${groupId}` : '/activity', { replace: true });
      }
    } catch (e) {
      if (errCode(e) === 'REQUIRES_CORRECTION') setNeedsCorrection(true);
      else setSaveError(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  const saveCorrection = async () => {
    setSaving(true);
    try {
      const r = await Expenses.correct(editId, { ...payload(), reason: correctionReason.trim() }, files);
      toast('Correction recorded');
      bump();
      navigate(`/expenses/${r.expense.id}`, { replace: true });
    } catch (e) {
      setSaveError(errMsg(e));
      setNeedsCorrection(false);
    } finally {
      setSaving(false);
    }
  };

  if (loadError) return <main className={pageMain}><ErrorState message={loadError} onRetry={() => window.location.reload()} /></main>;
  if (!groups) return <PageLoader />;
  if (!groups.length) {
    return (
      <main className={pageMain}>
        <EmptyState art="groups" title="Create a group first" body="Expenses are split between members of a group.">
          <button type="button" onClick={() => navigate('/groups/new')} className={cx(btnPrimary, 'px-5 py-2.5 text-label-md')}>{t('Create Group')}</button>
        </EmptyState>
      </main>
    );
  }
  if (isEdit && group && !group.group.isHost) {
    return <main className={pageMain}><ErrorState title="Only the group host can edit expenses" message="Ask the host of this group to make the change." /></main>;
  }

  return (
    <main className={pageMain}>
      {/* Evenly Smart */}
      {!isEdit && (
        <div className={cx(cardVariant, 'p-4 flex flex-col gap-3', params.get('scan') && 'ring-2 ring-light-primary dark:ring-dark-primary')}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className={cx('font-title text-title-md', textMain)}>{t('Evenly Smart')}</p>
              <p className={cx('font-body text-body-sm', textMuted)} aria-live="polite">
                {scanning ? t('Reading your bill…') : aiOn ? t('AI reads the bill. You check it.') : ocrAvailable ? t('Scan receipt to extract & review') : t('OCR not configured – the photo will be attached')}
              </p>
            </div>
            <button ref={scanBtnRef} type="button" disabled={scanning || (aiOn && !group)} onClick={() => scanRef.current.click()} className={cx(btnPrimary, 'px-4 py-2 text-label-md shrink-0 inline-flex items-center gap-1.5')}>
              {scanning ? <Spinner /> : <ScanLine size={16} aria-hidden="true" />} {t('Scan Bill')}
            </button>
            <input ref={scanRef} type="file" accept="image/*" hidden onChange={onScanFile} />
          </div>
          {aiOn && (
            <div className="flex flex-col gap-2">
              <label htmlFor="aiNote" className={cx('font-label text-label-md', textMuted)}>{t('Who had what? (optional)')}</label>
              <textarea id="aiNote" rows={2} maxLength={400} value={sentence} onChange={(e) => setSentence(e.target.value)} placeholder="e.g., Dinner 1600, Tasha had drinks 200" className={cx('w-full rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest px-3 py-2 font-body text-body-md', textMain)} />
              {sentence.trim().length >= 5 && (
                <button type="button" disabled={scanning || !group} onClick={() => readWithAi(null)} className={cx(btnSecondary, 'self-start px-4 py-2 text-label-md inline-flex items-center gap-1.5')}><Sparkles size={16} aria-hidden="true" /> {t('Split from this note')}</button>
              )}
              <p className={cx('font-body text-body-sm', textMuted)}>{t('The photo, your note and first names are sent to Google’s AI to read the bill. Phone numbers and balances are not.')}</p>
            </div>
          )}
        </div>
      )}

      {/* Check what the AI read */}
      {aiBill && group && (
        <section className={cx(card, 'p-4 flex flex-col gap-3')} aria-labelledby="aiHead">
          <div className="flex items-center justify-between gap-2">
            <h2 id="aiHead" className={cx('font-title text-title-md', textMain)}>{t('Check what the AI read')}</h2>
            <span className={cx('font-headline text-title-lg tabular-nums', textMain)}>{inr(aiBill.totalPaise)}</span>
          </div>
          {(aiBill.unsure || (aiBill.items.length > 0 && !aiBill.addsUp)) && (
            <p role="status" className="rounded-lg bg-pending-container text-on-pending-container p-3 font-body text-body-sm">
              {aiBill.unsure || `The items and the total differ by ${inr(Math.abs(aiBill.differencePaise))}. Check the bill before you use this.`}
            </p>
          )}
          {aiBill.items.length > 0 && <p className={cx('font-body text-body-sm', textMuted)}>{t('Tap a name to change who had it.')}</p>}
          {aiBill.items.map((it, i) => (
            <div key={`${it.name}-${i}`} className="flex flex-col gap-1.5 border-t border-light-outline-variant dark:border-dark-outline-variant pt-2.5">
              <div className="flex justify-between gap-3">
                <span className={cx('font-body text-body-md min-w-0 truncate', textMain)}>{it.name}{it.quantity > 1 ? ` × ${it.quantity}` : ''}</span>
                <span className={cx('font-body text-body-md tabular-nums', textMain)}>{inr(it.amountPaise)}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {members.map((m) => {
                  const on = !it.userIds.length || it.userIds.includes(m.id);
                  return <button key={m.id} type="button" aria-pressed={on} onClick={() => toggleEater(i, m.id)} className={cx('min-h-[36px] px-3 rounded-full border font-label text-label-sm', on ? 'border-light-primary bg-light-primary-container text-light-primary dark:border-dark-primary dark:bg-dark-primary-container dark:text-dark-primary font-bold' : cx('border-light-outline-variant dark:border-dark-outline-variant', textMuted))}>{on ? '✓ ' : ''}{m.isYou ? t('You') : m.name.split(' ')[0]}</button>;
                })}
              </div>
            </div>
          ))}
          {aiBill.taxPaise + aiBill.servicePaise > 0 && <p className={cx('font-body text-body-sm tabular-nums', textMuted)}>{t('Tax and service charge')}: {inr(aiBill.taxPaise + aiBill.servicePaise)}. {t('Shared in line with what each person had.')}</p>}
          <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low p-3 flex flex-col gap-1">
            {members.filter((m) => aiShares[m.id]).map((m) => (
              <p key={m.id} className={cx('flex justify-between font-body text-body-md tabular-nums', textMain)}><span>{m.isYou ? t('You') : m.name}</span><span>{inr(aiShares[m.id], { decimals: true })}</span></p>
            ))}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => { if (aiBill.file) setFiles((x) => [...x, aiBill.file].slice(0, 5)); setAiBill(null); }} className={cx(btnSoft, 'flex-1 py-2.5 text-label-md')}>{t('Fill in by hand')}</button>
            <button type="button" onClick={applyAi} className={cx(btnPrimary, 'flex-1 py-2.5 text-label-md')}>{t('Use this split')}</button>
          </div>
        </section>
      )}

      {/* Review Extracted Details Step */}
      {review && (
        <section className="rounded-xl bg-pending-container/40 border border-pending p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className={cx('font-title text-title-md', textMain)}>Review extracted details</h2>
            <span className="font-mono text-label-sm text-on-pending-container bg-pending-container px-2 py-0.5 rounded-full">OCR {review.confidence}%</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Merchant" htmlFor="ocrMerchant">
              <Input id="ocrMerchant" value={review.merchant} onChange={(e) => setReview({ ...review, merchant: e.target.value })} className="!bg-light-surface-container-lowest dark:!bg-dark-surface-container-lowest" />
            </Field>
            <Field label="Extracted ₹" htmlFor="ocrAmount">
              <Input id="ocrAmount" type="number" step="0.01" value={review.amount} onChange={(e) => setReview({ ...review, amount: e.target.value })} className="font-mono !bg-light-surface-container-lowest dark:!bg-dark-surface-container-lowest" />
            </Field>
            <Field label="Bill date" htmlFor="ocrDate" className="col-span-2">
              <Input id="ocrDate" type="date" value={review.date || ''} onChange={(e) => setReview({ ...review, date: e.target.value })} className="!bg-light-surface-container-lowest dark:!bg-dark-surface-container-lowest" />
            </Field>
          </div>
          {!review.merchant && !review.amount && <p className={cx('font-body text-body-sm', textMuted)}>We couldn't read this bill clearly. Type the details above or apply to attach the photo.</p>}
          <button type="button" onClick={applyScan} className={cx(btnPrimary, 'py-2.5 text-label-md')}>Apply to Expense Form</button>
        </section>
      )}

      <div className={cx(card, 'p-4 flex flex-col gap-3')}>
        <Field label={t('Expense Title')} htmlFor="expTitle" error={titleError}>
          <Input id="expTitle" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="e.g., Coastal Resort Dinner" invalid={!!titleError} />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label={t('Group')} htmlFor="expGroup">
            <Select id="expGroup" value={groupId} disabled={isEdit} onChange={(e) => setGroupId(e.target.value)}>
              {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </Select>
          </Field>
          <Field label={t('Paid by')} htmlFor="expPaidBy">
            <Select id="expPaidBy" value={paidBy} onChange={(e) => setPaidBy(e.target.value)} disabled={!group}>
              {members.map((m) => <option key={m.id} value={m.id}>{m.isYou ? `${m.name} (You)` : m.name}</option>)}
            </Select>
          </Field>
        </div>

        <Field label={t('Total Amount (₹)')} htmlFor="expAmt" error={amountError}>
          <Input id="expAmt" type="number" inputMode="decimal" step="0.01" min="0" value={amount} onChange={(e) => changeAmount(e.target.value)} placeholder="0.00" className="font-headline text-headline-md tabular-nums" invalid={!!amountError} />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label={t('Date')} htmlFor="expDate">
            <Input id="expDate" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="px-3 py-2" />
          </Field>
          <Field label={t('Category')} htmlFor="expCat">
            <Select id="expCat" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </Select>
          </Field>
        </div>

        <Field label={`${t('Notes')} *`} htmlFor="expNotes" error={notesError}>
          <NotesInput id="expNotes" value={notes} onChange={setNotes} category={category} placeholder="e.g., Main course + drinks" invalid={!!notesError} />
        </Field>

        <label className="min-h-[44px] flex items-center justify-between gap-3 cursor-pointer pt-1">
          <span className="flex items-start gap-2">
            <Lock size={16} className={cx('mt-0.5 shrink-0', textMuted)} aria-hidden="true" />
            <span>
              <span className={cx('block font-title text-title-md', textMain)}>Private expense</span>
              <span className={cx('block font-body text-body-sm', textMuted)}>Only selected participants (and the group host) can see the details. Group totals still include it.</span>
            </span>
          </span>
          <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} className="w-5 h-5 rounded text-light-primary shrink-0" />
        </label>
      </div>

      {/* Split Method Card */}
      <div className={cx(card, 'p-4 flex flex-col gap-3')}>
        <div className="flex items-center justify-between gap-2">
          <h2 className={cx('font-title text-title-md', textMain)}>{t('Split Method')}</h2>
          <span className={cx('px-2.5 py-1 rounded-full font-mono text-label-sm tabular-nums', preview.valid ? 'bg-success-container text-on-success-container' : !totalPaise && !submitted ? cx('bg-light-surface-container dark:bg-dark-surface-container', textMuted) : 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container')}>{preview.message}</span>
        </div>
        <div className="grid grid-cols-4 gap-1 p-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low" role="tablist">
          {MODES.map(([m, l]) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => changeMode(m)} className={mode === m ? segActive : segIdle}>{t(l)}</button>
          ))}
        </div>

        {group && members.length > 2 && (
          <div className="flex items-center justify-between gap-2">
            <span className={cx('font-body text-body-sm tabular-nums', textMuted)}>{activeIds.length} {t('of')} {members.length} {t('people')}</span>
            <button type="button" onClick={() => toggleAll(activeIds.length !== members.length)} className="min-h-[36px] px-1 font-label text-label-md font-bold text-light-primary dark:text-dark-primary">{activeIds.length === members.length ? t('Only me') : t('Select everyone')}</button>
          </div>
        )}
        {!group ? <Spinner /> : (
          <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            {members.map((m) => {
              const on = !!selected[m.id];
              return (
                <div key={m.id} className="py-2.5 flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2.5 min-h-[44px] cursor-pointer min-w-0">
                    <input type="checkbox" checked={on} onChange={() => toggleMember(m.id)} className="w-5 h-5 rounded text-light-primary shrink-0" />
                    <span className={cx('font-body text-body-md truncate', textMain)}>{m.isYou ? `${m.name} (You)` : m.name}</span>
                  </label>
                  <div className="flex items-center gap-2 shrink-0">
                    {mode !== 'equal' && <span className={cx('font-mono text-body-sm', textMuted)}>{UNIT[mode]}</span>}
                    {mode !== 'equal' && (
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      aria-label={`${m.name} ${mode} value`}
                      value={!on ? '0.00' : values[m.id] ?? ''}
                      disabled={!on}
                      onChange={(e) => setValues({ ...values, [m.id]: e.target.value })}
                      className={cx('w-20 min-h-[44px] text-right rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-2 py-1 font-mono text-mono-md tabular-nums disabled:opacity-40', textMain)}
                    />
                    )}
                    {/* Exact: the box already shows the amount, so it isn't repeated */}
                    {mode !== 'exact' && <span className={cx('font-mono text-body-sm min-w-[4.5rem] text-right tabular-nums', mode === 'equal' && on ? textMain : textMuted)}>{inr(on ? amountFor(m.id) : 0, { decimals: true })}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {submitted && !preview.valid && <p className={cx('font-body text-body-sm', textError)}>Split amounts must match the total exactly before saving.</p>}
      </div>

      {/* Bill / photo attachments (Feature 9) */}
      <div className={cx(card, 'p-4 flex flex-col gap-3')}>
        <h2 className={cx('font-title text-title-md', textMain)}>Bill proof</h2>
        <AttachmentPicker
          files={files}
          onChange={setFiles}
          existing={existing}
          expenseId={editId}
          onRemoveExisting={(id) => { setExisting(existing.filter((a) => a.id !== id)); setRemoveIds([...removeIds, id]); }}
        />
      </div>

      {saveError && <p role="alert" className={cx('font-body text-body-sm text-center', textError)}>{saveError}</p>}
      <button type="button" onClick={save} disabled={saving || !preview.valid || !group} className={cx(btnPrimary, 'w-full py-3.5 text-label-lg')}>
        {saving ? 'Saving…' : isEdit ? 'Save Changes' : t('Confirm & Save Expense')}
      </button>

      <ConfirmDialog
        open={needsCorrection}
        title="Record a correction?"
        body="A payment in this group was confirmed after this expense was added, so its amounts can't be silently changed. EVENLY will keep the original (marked “corrected”) and record a linked correction with your new values. Everyone involved is notified."
        confirmLabel="Record correction"
        busy={saving}
        onCancel={() => setNeedsCorrection(false)}
        onConfirm={saveCorrection}
      >
        <Field label="Reason (optional)" htmlFor="corrReason">
          <Input id="corrReason" value={correctionReason} onChange={(e) => setCorrectionReason(e.target.value)} placeholder="e.g., Bill total was ₹2,300 not ₹2,400" />
        </Field>
      </ConfirmDialog>
    </main>
  );
}
