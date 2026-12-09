// Month calendar on the events page: which dates are free for an event. Data: /api/availability (statuses only).
import { esc } from './common.js';

const MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
const LABEL = { open: 'פנוי', closed: 'סגור להזמנות', full: 'מלא', past: 'לא זמין' };

export function availabilityCalendar(root, onPick) {
  if (!root) return;
  const now = new Date();
  let y = Number(now.toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' }).slice(0, 4));
  let m = Number(now.toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' }).slice(5, 7));
  const start = { y, m };

  async function draw() {
    const month = `${y}-${String(m).padStart(2, '0')}`;
    root.setAttribute('aria-busy', 'true');
    const data = await fetch(`/api/availability?month=${month}`).then((r) => r.json()).catch(() => null);
    root.removeAttribute('aria-busy');
    if (!data?.days) {
      root.innerHTML = '<p class="muted">לא הצלחנו לטעון את היומן. אפשר לשלוח בקשה עם תאריך ונחזור אליכם.</p>';
      return;
    }
    // first load: skip ahead to the first month that has a free date (e.g. at the end of a month)
    if (!draw.moved && !Object.values(data.days).includes('open') && month < data.rules.last.slice(0, 7)) {
      draw.moved = true;
      m += 1;
      if (m === 13) { m = 1; y++; }
      start.y = y; start.m = m;
      return draw();
    }
    draw.moved = true;
    const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    const isStart = y === start.y && m === start.m;
    const lastAllowed = data.rules.last.slice(0, 7);
    root.innerHTML = `
      <div class="av-head">
        <button type="button" class="icon-btn" data-step="-1" aria-label="חודש קודם" ${isStart ? 'disabled' : ''}>→</button>
        <h3 aria-live="polite">${MONTHS[m - 1]} ${y}</h3>
        <button type="button" class="icon-btn" data-step="1" aria-label="חודש הבא" ${month >= lastAllowed ? 'disabled' : ''}>←</button>
      </div>
      <div class="av-grid">
        ${['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'].map((d) => `<span class="av-dh" aria-hidden="true">${d}׳</span>`).join('')}
        ${'<span></span>'.repeat(first)}
        ${Object.entries(data.days).map(([d, st]) => `<button type="button" class="av-day ${st}" data-date="${d}" ${st === 'past' ? 'disabled' : ''} ><span class="n">${Number(d.slice(8))}</span><span class="sr-only"> ב${MONTHS[m - 1]} – </span>${st === 'past' ? `<span class="sr-only">${LABEL[st]}</span>` : `<small>${{ open: 'פנוי', full: 'מלא', closed: 'סגור' }[st]}</small>`}</button>`).join('')}
      </div>
      <div class="av-legend"><span class="open">פנוי</span><span class="full">מלא</span><span class="closed">סגור להזמנות</span></div>
      <p class="av-msg" role="status" aria-live="polite"></p>`;
  }

  root.addEventListener('click', (e) => {
    const step = e.target.closest('[data-step]');
    if (step && !step.disabled) {
      m += Number(step.dataset.step);
      if (m === 0) { m = 12; y--; }
      if (m === 13) { m = 1; y++; }
      return draw();
    }
    const day = e.target.closest('[data-date]');
    if (!day || day.disabled) return;
    const msg = root.querySelector('.av-msg');
    const d = day.dataset.date;
    const nice = d.split('-').reverse().join('/');
    if (day.classList.contains('open')) {
      msg.className = 'av-msg ok';
      msg.textContent = `✓ ${nice} פנוי! התאריך מולא בטופס הבקשה.`;
      root.querySelectorAll('.av-day.sel').forEach((x) => x.classList.remove('sel'));
      day.classList.add('sel');
      onPick(d);
    } else {
      msg.className = 'av-msg bad';
      msg.textContent = `${nice}: ${day.classList.contains('full') ? 'התאריך כבר מלא' : 'התאריך סגור להזמנות'} – לא ניתן להזמין בתאריך הזה. אפשר לבחור תאריך אחר.`;
    }
  });
  draw();
}
export default availabilityCalendar;
void esc;
