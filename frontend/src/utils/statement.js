/** Turns my bills and payments into a neat picture (PNG) or an A4 PDF, drawn on the phone itself. No extra library. */
const W = 1240; const H = 1754; const M = 80; const ROW = 84; const HEAD = 470; const FOOT = 90;
const FONT = '"Plus Jakarta Sans", "Noto Sans Tamil", "Noto Sans Devanagari", system-ui, sans-serif';
const MAX_PNG_ROWS = 60;
const money = (v) => `₹${Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
const day = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function pen(c) {
  const text = (s, x, y, { size = 26, weight = 500, color = '#1C1D1F', align = 'left', max } = {}) => {
    c.font = `${weight} ${size}px ${FONT}`; c.fillStyle = color; c.textAlign = align;
    let v = String(s ?? '');
    if (max && c.measureText(v).width > max) {
      while (v && c.measureText(`${v}…`).width > max) v = [...v].slice(0, -1).join('');
      v += '…';
    }
    c.fillText(v, x, y);
  };
  const box = (x, y, w, h, r, color) => {
    c.fillStyle = color; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fill();
  };
  return { text, box };
}

function logo(box, x, y, s) {
  const u = s / 64;
  box(x, y, s, s, 15 * u, '#0F766E');
  [[17, 16, 30, '#fff'], [17, 27.75, 13.5, '#fff'], [33.5, 27.75, 13.5, '#F2B880'], [17, 39.5, 30, '#fff']].forEach(([a, b, w, k]) => box(x + a * u, y + b * u, w * u, 8.5 * u, 4.25 * u, k));
}

function draw(rows, info, height, page, pages) {
  const el = document.createElement('canvas'); el.width = W; el.height = height;
  const c = el.getContext('2d'); const { text, box } = pen(c);
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, height);
  let y = M;
  logo(box, M, y, 72);
  text('evenly', M + 92, y + 49, { size: 40, weight: 800 });
  text('My statement', W - M, y + 32, { size: 30, weight: 700, align: 'right' });
  text(info.date, W - M, y + 68, { size: 24, color: '#5F6368', align: 'right' });
  if (page === 1) {
    box(M, 190, W - 2 * M, 170, 28, '#0D5F58');
    const cell = (W - 2 * M) / 3;
    [['Name', info.name], ['My share of bills', money(info.share)], ['Bills and payments', `${info.bills} and ${info.pays}`]].forEach(([a, b], i) => {
      text(a, M + 36 + i * cell, 250, { size: 24, color: 'rgba(255,255,255,.75)' });
      text(b, M + 36 + i * cell, 304, { size: 34, weight: 700, color: '#fff', max: cell - 50 });
    });
    y = 400;
  } else y = 190;
  box(M, y, W - 2 * M, 56, 14, '#E3F2EF');
  const X = { date: M + 20, what: M + 200, by: M + 590, amt: W - M - 210, share: W - M - 20 };
  const h = { size: 23, weight: 700, color: '#0B4F4A' };
  text('Date', X.date, y + 37, h); text('What', X.what, y + 37, h); text('Paid by', X.by, y + 37, h);
  text('Amount', X.amt, y + 37, { ...h, align: 'right' }); text('My share', X.share, y + 37, { ...h, align: 'right' });
  y += 70;
  if (!rows.length) text('No bills yet. Add your first bill and it will show here.', W / 2, y + 80, { size: 28, color: '#5F6368', align: 'center' });
  rows.forEach((r) => {
    const pay = r.type === 'payment';
    text(day(r.date), X.date, y + 44, { size: 23, color: '#5F6368' });
    text(pay ? `Paid to ${r.paidTo}` : r.description, X.what, y + 34, { size: 26, weight: 700, max: 370 });
    text(pay ? `${r.group} · ${r.status}` : r.group, X.what, y + 64, { size: 21, color: '#5F6368', max: 370 });
    text(String(r.paidBy || '').split(' ')[0], X.by, y + 44, { size: 23, max: X.amt - X.by - 125 });
    text(money(r.amount), X.amt, y + 44, { size: 25, weight: 600, align: 'right' });
    text(pay ? '–' : money(r.yourShare), X.share, y + 44, { size: 25, weight: 700, color: '#0F766E', align: 'right' });
    c.fillStyle = '#E4E6EA'; c.fillRect(M, y + ROW - 2, W - 2 * M, 2);
    y += ROW;
  });
  text(info.note || 'Made with Evenly · evenly-sg.onrender.com', M, height - 46, { size: 21, color: '#5F6368' });
  text(`${page} / ${pages}`, W - M, height - 46, { size: 21, color: '#5F6368', align: 'right' });
  return el;
}

/** Smallest valid PDF: one JPEG picture per A4 page */
export function pdfFromJpegs(images) {
  const enc = new TextEncoder(); const parts = []; const at = []; let size = 0;
  const put = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); size += b.length; };
  const obj = (n, f) => { at[n] = size; put(`${n} 0 obj\n`); f(); put('\nendobj\n'); };
  put('%PDF-1.4\n');
  obj(1, () => put('<</Type/Catalog/Pages 2 0 R>>'));
  obj(2, () => put(`<</Type/Pages/Count ${images.length}/Kids[${images.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`));
  images.forEach(({ bytes, w, h }, i) => {
    const n = 3 + i * 3; const s = 'q 595.28 0 0 841.89 0 0 cm /I Do Q';
    obj(n, () => put(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I ${n + 1} 0 R>>>>/Contents ${n + 2} 0 R>>`));
    obj(n + 1, () => { put(`<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${bytes.length}>>stream\n`); put(bytes); put('\nendstream'); });
    obj(n + 2, () => put(`<</Length ${s.length}>>stream\n${s}\nendstream`));
  });
  const start = size; const total = at.length;
  put(`xref\n0 ${total}\n0000000000 65535 f \n${at.slice(1).map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer<</Size ${total}/Root 1 0 R>>\nstartxref\n${start}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}

export async function saveStatement(data, user, format) {
  const all = data.transactions || [];
  const bills = all.filter((r) => r.type === 'expense');
  const info = { name: user.name || 'Me', date: day(new Date().toLocaleDateString('en-CA')), share: bills.reduce((a, r) => a + Number(r.yourShare || 0), 0), bills: bills.length, pays: all.length - bills.length };
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  let blob;
  if (format === 'png') {
    const rows = all.slice(0, MAX_PNG_ROWS);
    if (all.length > rows.length) info.note = `Latest ${rows.length} of ${all.length}. The PDF has all of them.`;
    const el = draw(rows, info, Math.max(900, HEAD + rows.length * ROW + FOOT + 20), 1, 1);
    blob = await new Promise((ok) => { el.toBlob(ok, 'image/png'); });
    if (!blob) throw new Error('Could not make the picture. Please try the PDF.');
  } else {
    const first = Math.floor((H - HEAD - FOOT) / ROW); const next = Math.floor((H - 260 - FOOT) / ROW);
    const pages = [all.slice(0, first)];
    for (let i = first; i < all.length; i += next) pages.push(all.slice(i, i + next));
    blob = pdfFromJpegs(pages.map((rows, i) => {
      const raw = atob(draw(rows, info, H, i + 1, pages.length).toDataURL('image/jpeg', 0.92).split(',')[1]);
      return { bytes: Uint8Array.from(raw, (k) => k.charCodeAt(0)), w: W, h: H };
    }));
  }
  const a = document.createElement('a'); const url = URL.createObjectURL(blob);
  a.href = url; a.download = `Evenly_Statement_${new Date().toLocaleDateString('en-CA')}.${format}`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  return a.download;
}
