// общее для страниц игр: язык, кадры, вкладки
export const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const COMMON = { railA: 'Games and sections', railFeed: 'Feed', railFeedS: 'Videos, frames and news', railFv: 'Family Vacation', railFvS: 'Horror, Mac demo out now', railHzS: 'Racing game, in development', railNt: 'Night Train 2', railNtS: 'Horror, in development', skip: 'Skip to the game', railShots: 'Screenshots', railNext: 'What comes next', prev: 'Previous frame', next: 'Next frame', close: 'Close', nowH: 'What already works', nextH: 'What comes next', see: 'See the screenshots', toFv: 'Family Vacation demo' };
let lang = 'ru'; try { lang = localStorage.lang || (/^(ru|kk|uk|be|ky|uz)/.test(navigator.language) ? 'ru' : 'en'); } catch { }
export const isEn = () => lang === 'en';

export function setup(en, onLang) {
  const EN = { ...COMMON, ...en }, RU = {}, T = k => (lang === 'en' ? EN : RU)[k];
  $$('[data-t]').forEach(e => { RU[e.dataset.t] ??= e.textContent; }); $$('[data-a]').forEach(e => { RU[e.dataset.a] ??= e.getAttribute('aria-label'); });
  function setLang(l) {
    lang = l; try { localStorage.lang = l; } catch { } document.documentElement.lang = l;
    $$('[data-t]').forEach(e => { e.textContent = T(e.dataset.t); }); $$('[data-a]').forEach(e => e.setAttribute('aria-label', T(e.dataset.a)));
    $('#lang').textContent = l === 'ru' ? 'English' : 'Русский'; $('#lang').lang = l === 'ru' ? 'en' : 'ru'; onLang?.();
  }
  $('#lang').onclick = () => setLang(lang === 'ru' ? 'en' : 'ru'); setLang(lang);

  if (!$('#view')) return; // в ленте просмотр кадров свой
  const view = $('#view'), shots = $$('.shot'); let at = 0;
  const go = i => { at = (i + shots.length) % shots.length; const k = shots[at].dataset.shot; $('#viewI').src = `img/s_${k}.webp`; $('#viewI').alt = $('#viewT').textContent = T('s_' + k); };
  shots.forEach((b, i) => { b.onclick = () => { go(i); view.showModal(); }; });
  $('#viewP').onclick = () => go(at - 1); $('#viewN').onclick = () => go(at + 1); $('#viewX').onclick = () => view.close(); view.onclick = e => { if (e.target === view) view.close(); };
  view.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); go(at + d); } };
}

// шторка: тянешь границу между двумя кадрами
export function wipes() {
  for (const w of $$('.wipe')) {
    const r = w.querySelector('input'); const from = +(w.dataset.from || 96); let touched = false; const put = v => { w.style.setProperty('--x', v + '%'); }; r.oninput = () => { touched = true; put(r.value); }; put(calm ? 50 : from);
    if (calm) continue; // один раз сама приоткрывается, чтобы было видно, что её можно тянуть
    r.value = from; const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); let t0 = 0; const step = n => { if (touched) return; t0 ||= n; const t = Math.min(1, (n - t0) / 1300), v = from + (50 - from) * (1 - (1 - t) ** 3); r.value = v; put(v); if (t < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }, { threshold: .45 }); io.observe(w);
  }
}
