import { Scene, image, clamp, mix, ss } from './scene.js';
import { EN, RU, LINES, TAPES } from './text.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let scene = null;
const show = (el, on) => { el.hidden = !on; };

// ---------- язык
$$('[data-t]').forEach(e => { RU[e.dataset.t] ??= e.textContent; }); RU.spot = $('#spot').getAttribute('aria-label'); RU.tapesA = 'Кассеты'; RU.railA = 'Игры и разделы'; RU.prev = 'Предыдущий кадр'; RU.next = 'Следующий кадр'; RU.charge = 'Заряд';
let lang = 'ru'; try { lang = localStorage.lang || (/^(ru|kk|uk|be|ky|uz)/.test(navigator.language) ? 'ru' : 'en'); } catch { }
const T = k => (lang === 'en' ? EN : RU)[k];
function setLang(l, first) {
  lang = l; try { localStorage.lang = l; } catch { } document.documentElement.lang = l; document.title = T('title') + ' | Dead Tape';
  $$('[data-t]').forEach(e => { e.textContent = T(e.dataset.t); }); $$('[data-a]').forEach(e => e.setAttribute('aria-label', T(e.dataset.a)));
  $('#lang').textContent = l === 'ru' ? 'English' : 'Русский'; $('#lang').lang = l === 'ru' ? 'en' : 'ru'; $('#sound').textContent = T(sound.on ? 'soundOn' : 'soundOff'); if (foundEarly) $('#endP').textContent = T('endP2');
  $$('.tape small').forEach(e => { e.dataset.ru ??= e.textContent; e.textContent = l === 'ru' ? e.dataset.ru : e.dataset.ru.replace(/(\d+)\.(\d+)/, '$2/$1'); }); $('#tapeSub').textContent = '';
  stopVoice(); $$('.key b').forEach(b => { b.textContent = l === 'ru' ? b.textContent.replace('.', ',') : b.textContent.replace(',', '.'); }); if (!first) drawTitle(true);
}

$('#lang').onclick = () => setLang(lang === 'ru' ? 'en' : 'ru');

// ---------- звук: всё через Web Audio, иначе Safari молчит и не слушается громкости
const sound = { on: false }, clips = {}; let ctx = null, windGain = null, voice = 0, playing = null;
const wake = () => { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume().catch(() => { }); };
const clip = n => clips[n] ??= fetch(`audio/${n}.mp3`).then(r => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }).then(d => ctx.decodeAudioData(d)).catch(e => { delete clips[n]; throw e; });
async function start(n, vol = 1, loop = false, still = () => true) {
  const d = await clip(n); if (!still()) return null; const src = ctx.createBufferSource(), gain = ctx.createGain(); src.buffer = d; src.loop = loop; gain.gain.value = vol; src.connect(gain).connect(ctx.destination); src.start(); return { src, gain };
}
function wind() { // под голосом ветер тише, чтобы был слышен рык
  if (!ctx) return; const v = !sound.on || $('#trailer').open ? 0 : playing ? .13 : .55;
  if (!windGain && v) { windGain = true; start('wind', 0, true).then(w => { windGain = w.gain; wind(); }).catch(() => { windGain = null; }); }
  if (windGain?.gain) windGain.gain.setTargetAtTime(v, ctx.currentTime, .25);
}
$('#sound').onclick = () => {
  wake(); sound.on = !sound.on; $('#sound').setAttribute('aria-pressed', sound.on); $('#sound').textContent = T(sound.on ? 'soundOn' : 'soundOff');
  if (sound.on) for (const n of ['stall', 'roar', 'rewind']) clip(n).catch(() => { }); wind();
};
const fx = (n, v) => { if (sound.on) start(n, v).catch(() => { }); };
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
function stopVoice() { voice++; try { playing?.src?.stop(); } catch { } playing = null; if (scene) scene.s.tape = -1; $$('.key,.tape').forEach(b => b.setAttribute('aria-pressed', false)); show($('#ask'), false); needle(98); wind(); }
async function speak(keys, sub, btn) { // реплики подряд, субтитр меняется вместе с голосом
  wake(); stopVoice(); const me = voice; btn?.setAttribute('aria-pressed', true); playing = {}; wind();
  for (const k of keys) {
    let p = null; try { p = await start(k, 1, false, () => me === voice); } catch { } if (me !== voice) return false;
    sub.textContent = LINES[k][lang === 'en' ? 1 : 0]; playing = p || {}; await new Promise(r => { if (p) p.src.onended = r; else setTimeout(r, 3200); }); if (me !== voice) return false;
  }
  playing = null; wind(); btn?.setAttribute('aria-pressed', false); return true;
}

// ---------- радио
const needle = f => { $('#needle').style.setProperty('--f', f); };
const mom = ['home_l', 'fork_t', 'fork_l', 'home_t']; let mi = 0, last = null;
$('#kNorth').onclick = async e => { const b = e.currentTarget; if (b.getAttribute('aria-pressed') === 'true') return stopVoice(); const p = speak(['rn0', 'rn1', 'rn2', 'rn3'], $('#radioSub'), b); needle(101.7); await p; };
$('#kHome').onclick = async e => { const b = e.currentTarget; last = mom[mi++ % mom.length]; const p = speak([last], $('#radioSub'), b); needle(94.9); if (await p) show($('#ask'), true); };
const answer = isMom => { const truth = last.endsWith('_t'); $('#radioSub').textContent = T(isMom === truth ? (truth ? 'rightMom' : 'right') : (truth ? 'wrongMom' : 'wrong')); show($('#ask'), false); $('#kHome').focus({ preventScroll: true }); if (isMom && !truth) fx('roar', .5); };
$('#isMom').onclick = () => answer(true); $('#notMom').onclick = () => answer(false);

// ---------- кассеты
$$('.tape').forEach(b => { b.onclick = async () => { const i = +b.dataset.tape, was = b.getAttribute('aria-pressed') === 'true'; if (was) { stopVoice(); $('#tapeSub').textContent = ''; return; } const p = speak(TAPES[i], $('#tapeSub'), b); if (scene) scene.s.tape = i; if (await p) { if (scene) scene.s.tape = -1; } }; });

// ---------- записки
$$('[name=where]').forEach(r => { r.onchange = () => { $('#files').dataset.n = r.value; }; }); $('#files').dataset.n = $('[name=where]:checked').value;

// ---------- трейлер
const dlg = $('#trailer'), video = $('#video');
$$('[data-trailer]').forEach(b => { b.onclick = () => { stopVoice(); show($('#cover'), true); show(video, false); dlg.showModal(); $('#play').focus(); wind(); }; });
$('#play').onclick = () => { if (!video.src) video.src = 'video/trailer.mp4'; show($('#cover'), false); show(video, true); video.currentTime = 0; video.play().catch(() => { }); video.focus(); };
$('#close').onclick = () => dlg.close(); dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
dlg.onclose = () => { video.pause(); wind(); };

// ---------- кадры из игры
const view = $('#view'), shots = $$('.shot'); let at = 0;
const frameAt = i => { at = (i + shots.length) % shots.length; const k = shots[at].dataset.shot; $('#viewI').src = `img/s_${k}.webp`; $('#viewI').alt = $('#viewT').textContent = T('s_' + k); };
shots.forEach((b, i) => { b.onclick = () => { frameAt(i); view.showModal(); }; });
$('#viewP').onclick = () => frameAt(at - 1); $('#viewN').onclick = () => frameAt(at + 1); $('#viewX').onclick = () => view.close(); view.onclick = e => { if (e.target === view) view.close(); };
view.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); frameAt(at + d); } };

// ---------- название кровью: карта времени говорит, когда проступает каждая точка
const tc = $('#title'), tx = tc.getContext('2d'); let title = null, titleT = 0;
async function drawTitle(now) {
  const l = lang, im = n => image(`img/${n}.webp`); tc.setAttribute('aria-label', T('title'));
  try {
    const [c, m] = await Promise.all([im('title_' + l), im(`title_${l}_t`)]); if (l !== lang) return; tc.width = c.width; tc.height = c.height;
    const px = i => { const k = new OffscreenCanvas(c.width, c.height).getContext('2d', { willReadFrequently: true }); k.drawImage(i, 0, 0); return k.getImageData(0, 0, c.width, c.height); };
    title = { c: px(c), m: px(m).data, out: tx.createImageData(c.width, c.height) }; title.out.data.set(title.c.data); titleT = now || calm ? 9 : 0; paintTitle();
  } catch { const s = $('h1'); s.textContent = T('title'); s.classList.add('plain'); }
}
function paintTitle() { const o = title.out.data, a = title.c.data, m = title.m, t = titleT / 3.6 * 255; for (let i = 3; i < o.length; i += 4) { const k = (t - m[i - 3]) / 10 + .5; o[i] = k <= 0 ? 0 : k >= 1 ? a[i] : a[i] * k; } tx.putImageData(title.out, 0, 0); }

// ---------- сцена
let foundEarly = false, seenEnd = false, mode = 'ride', keys = [], tall = false;
const secs = $$('main > section');
function measure() {
  const vh = innerHeight; tall = innerWidth < innerHeight; keys = [];
  // если текст выше экрана (маленький телефон, крупный шрифт), блок сначала прокручивается до конца и только потом стоит
  for (const h of $$('.hold')) { const H = h.offsetHeight; h.style.setProperty('--top', Math.min(0, vh - H) + 'px'); h.parentElement.style.setProperty('--h', H + 'px'); }
  for (const s of secs) { const d = s.dataset, g = k => +((tall && d[k + 'Tall']) || d[k] || 0), [a, b] = d.z.split(' ').map(Number), top = s.offsetTop, len = Math.max(1, s.offsetHeight - vh), r = { yaw: g('yaw'), pitch: g('pitch'), side: g('side'), cab: g('cab') }; keys.push({ at: top, z: a, ...r }, { at: top + len, z: b, ...r }); }
}
function camera(y) {
  let i = 0; while (i < keys.length - 2 && y > keys[i + 1].at) i++; const a = keys[i], b = keys[i + 1], t = clamp((y - a.at) / Math.max(1, b.at - a.at)), e = i % 2 ? t * t * (3 - 2 * t) : t, o = {}; for (const k in a) o[k] = mix(a[k], b[k], e);
  o.cab = i % 2 ? (b.cab > a.cab ? ss(.45, .95, t) : a.cab > b.cab ? 1 - ss(.05, .5, t) : a.cab) : a.cab; return o;
}
addEventListener('resize', measure); document.fonts?.ready.then(measure);
let look = [0, 0], want = [0, 0]; addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5; want = [x * .13, -y * .05]; $('#files').style.setProperty('--mx', x.toFixed(3)); $('#files').style.setProperty('--my', y.toFixed(3)); }, { passive: true });

// события со светом: список [секунда, свет, медведь с семьёй]
let show_ = null; const run = list => { show_ = { t: 0, list }; };
function lights(dt, s) { if (!show_) return; show_.t += dt; let c = null; for (const k of show_.list) if (show_.t >= k[0]) c = k; if (c) { s.head = c[1]; s.family = c[2]; } if (show_.t > show_.list.at(-1)[0] + .1) show_ = null; }
let introDone = calm, ended = false, clockT = 0, t0 = 0, life = 0, cur = null;

function frame(now) {
  requestAnimationFrame(frame); const raw = (now - t0) / 1000 || .016, dt = Math.min(.1, raw); t0 = now; if (document.hidden || dlg.open || view.open) return; life += dt;
  if (title && titleT < 3.7) { titleT += dt; paintTitle(); }
  const y = scrollY, max = document.documentElement.scrollHeight - innerHeight, p = clamp(y / max), g = camera(y);
  if ((clockT += dt) > .2) { clockT = 0; document.body.classList.toggle('under', $$('.hold').some(h => { const r = h.getBoundingClientRect(); return r.top < -4 && r.bottom > 140; })); const m = 42 + Math.floor(p * 17), b = Math.round(23 - p * 19); $('#clock').textContent = '23:' + m; $('#pct').textContent = b + '%'; $('#charge').classList.toggle('low', b < 15); $('#charge').style.setProperty('--c', b / 100); }
  if (!scene) return;
  const s = scene.s, k = calm ? 1 : 1 - Math.exp(-dt * (mode === 'rewind' ? 30 : 5)); cur ??= { ...g }; const z0 = cur.z; for (const n in g) cur[n] += (g[n] - cur[n]) * k;
  Object.assign(s, { z: cur.z, yaw: cur.yaw, pitch: cur.pitch, side: cur.side, cab: clamp(cur.cab) }); s.vel += (clamp((cur.z - z0) / dt, -25, 25) - s.vel) * .2;
  look = look.map((v, i) => v + (want[i] - v) * Math.min(1, dt * 3)); s.look = calm ? [0, 0] : look;
  // первый экран: фары гаснут, он стоит на дороге, и его уже нет
  if (!introDone && life > 5.2 && y < innerHeight * .3 && mode === 'ride') { introDone = true; s.familyZ = tall ? 6.6 : 5.4; s.familyX = tall ? .2 : 2; run([[0, .15, 0], [.10, .8, 0], [.18, 0, 0], [.75, .9, 1], [1.75, 0, 1], [1.8, 0, 0], [2.25, .5, 0], [2.33, .1, 0], [2.45, 1, 0]]); setTimeout(() => fx('stall', .5), 60); }
  if (y > innerHeight * .3) introDone = true;
  if (cur.z > 183.5 && !ended) { ended = seenEnd = true; s.familyZ = 194.6; s.familyX = 0; if (calm) { s.family = 1; } else { run([[0, .2, 0], [.08, .7, 0], [.16, 0, 0], [1.1, .8, 1], [1.2, .1, 1], [1.34, 1, 1]]); setTimeout(() => fx('roar', .7), 1100); } }
  if (cur.z < 181 && ended) { ended = false; show_ = null; s.family = 0; s.head = 1; }
  lights(Math.min(raw, .4), s); s.stand = s.family ? 0 : 1; // медведь один: пока он на дороге, среди ёлок пусто
  s.lift += ((mode === 'find' || mode === 'found' ? 1 : 0) - s.lift) * Math.min(1, dt * 2);
  scene.render(dt, raw); place();
}
const spot = $('#spot');
function place() { // невидимая кнопка ровно поверх медведя
  const on = cur.z < 9 && scrollY < innerHeight * .6; if (spot.hidden === on) show(spot, on); show($('#hint'), on && mode === 'find'); if (!on) return; const p = scene.standPos(), a = scene.project([p[0], p[1] + 2.8, p[2]]), b = scene.project([p[0], p[1], p[2]]); if (!a || !b) return;
  const h = Math.max(56, (b[1] - a[1]) * innerHeight * 1.25); spot.style.cssText = `width:${h}px;height:${h}px;transform:translate(${a[0] * innerWidth - h / 2}px,${(a[1] + b[1]) / 2 * innerHeight - h / 2}px)`;
}
spot.onclick = () => {
  if (mode === 'found') return; if (mode === 'ride' && !seenEnd) { foundEarly = true; $('#endP').textContent = T('endP2'); } mode = 'found'; spot.classList.add('on'); show($('#intro'), false); show($('#found'), true); $('#found').focus({ preventScroll: true }); fx('roar', .45);
};
$('#rewind').onclick = () => {
  stopVoice(); if (ctx) wake(); fx('rewind', .8); const from = scrollY, t1 = performance.now(), D = calm ? 1 : 2600; mode = 'rewind'; document.body.classList.add('rewinding'); spot.classList.remove('on'); show($('#found'), false); show($('#intro'), true);
  const step = n => { const t = clamp((n - t1) / D), e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; scrollTo({ top: from * (1 - e), behavior: 'instant' }); if (scene) scene.s.rew = calm ? 0 : Math.sin(Math.PI * Math.min(1, t * 1.02)) ** .5 || 0; if (t < 1) return requestAnimationFrame(step); if (scene) scene.s.rew = 0; mode = scene ? 'find' : 'ride'; document.body.classList.remove('rewinding'); if (scene) { show(spot, true); spot.focus({ preventScroll: true }); } else $('#intro .go').focus({ preventScroll: true }); }; requestAnimationFrame(step);
};

// 3D включается, когда всё загрузилось; если браузер отобрал видеокарту, собираем сцену заново
let made = 0;
async function start3D() {
  const me = ++made; try { const sc = new Scene($('#forest'), calm); await sc.load(); if (me !== made) return; sc.render(.016); scene = sc; cur = null; life = 0; ended = false; document.body.classList.remove('flat'); document.body.classList.add('ready'); }
  catch (e) { if (me !== made) return; console.warn(e); document.body.classList.add('flat'); }
}
$('#forest').addEventListener('webglcontextlost', e => { e.preventDefault(); made++; scene = null; if (mode === 'find') mode = 'ride'; show(spot, false); show($('#hint'), false); document.body.classList.add('flat'); });
$('#forest').addEventListener('webglcontextrestored', start3D);

setLang(lang, true); measure(); requestAnimationFrame(frame); drawTitle(false); start3D();
