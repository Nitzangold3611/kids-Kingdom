// Static pages (accessibility, terms): header + footer only. Fills [data-s="field"] from the settings.
import { initLayout, $$ } from './common.js';

const c = await initLayout();
if (c) $$('[data-s]').forEach((el) => { el.textContent = c.settings[el.dataset.s] || el.textContent; });
