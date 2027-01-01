import { $, $$, calm, isEn, setup } from './page.js';
import * as cloud from './cloud.js';
const L = (ru, en) => isEn() ? en : ru, W = p => Array.isArray(p) ? L(...p) : p;

const FV = { who: ['Семейный Отпуск', 'Family Vacation'], href: './', go: ['К игре', 'See the game'] }, DEMO = { ...FV, href: './#demo', go: ['Скачать демо', 'Get the demo'] };
const HZ = { who: 'DAIYAMONDO HORAIZON', href: 'horizon.html', go: ['К игре', 'See the game'] }, NT = { who: ['Ночной Поезд 2', 'Night Train 2'], href: 'train.html', go: ['К игре', 'See the game'] };
const OURS = [
  { id: 'edit', ...DEMO, video: 'edit_bw', h: ['Не смотри ему в глаза', 'Do not look him in the eye'], p: ['Чёрно-белый эдит по игре.', 'A black and white edit of the game.'] },
  { id: 'v084', ...FV, shots: ['sign'], h: ['Версия 0.8.4', 'Version 0.8.4'], p: ['Свой лес: три вида елей сделаны с нуля. Звуки машины, ружья, леса и плёнки теперь настоящие записи.', 'A forest of our own: three kinds of firs made from scratch. The car, shotgun, forest and tape are now real recordings.'] },
  { id: 'hz-road', ...HZ, shots: ['hz_drive', 'hz_pass', 'hz_track', 'hz_wet'], h: ['Серпантин и дождь', 'Mountain road and rain'], p: ['Кадры из гонки. Она ещё делается.', 'Frames from our racing game. It is still in development.'] },
  { id: 'trailer', ...DEMO, video: 'trailer', h: ['Трейлер на старой плёнке', 'The trailer on old tape'], p: ['11 секунд зимнего леса.', '11 seconds of winter forest.'] },
  { id: 'nt-car', ...NT, shots: ['nt_kupe', 'nt_gangway', 'nt_aisle', 'nt_last'], h: ['Вагон без номера', 'The carriage with no number'], p: ['1987 год. Не каждый пассажир здесь человек.', '1987. Not every passenger here is human.'] },
  { id: 'v083', ...FV, shots: ['drive'], h: ['Версия 0.8.3', 'Version 0.8.3'], p: ['Новая машина семьи с живыми приборами и брошенные машины на дороге.', 'A new family car with working gauges, and abandoned cars on the road.'] },
  { id: 'edit-color', ...DEMO, video: 'edit_color', h: ['Тот же эдит в цвете', 'The same edit in colour'], p: ['Красного стало больше.', 'There is more red now.'] },
  { id: 'hz-car', ...HZ, shots: ['hz_paint', 'hz_crash', 'hz_dash'], h: ['До удара и после', 'Before the crash and after'], p: ['Кузов мнётся там, куда пришёлся удар.', 'The body bends where it was hit.'] },
  { id: 'v082', ...FV, shots: ['porch', 'stop', 'gun', 'tape'], h: ['Версия 0.8.2', 'Version 0.8.2'], p: ['Замёрзшее озеро, жилой дом на берегу и заброшенная деревня.', 'A frozen lake, a lived-in house on the shore and an abandoned village.'] },
  { id: 'nt-check', ...NT, shots: ['nt_check', 'nt_katya', 'nt_empty'], h: ['Ваш билет', 'Your ticket, please'], p: ['Сверь его с журналом, прежде чем пробить.', 'Check it against the journal before you punch it.'] },
  { id: 'v081', ...FV, shots: ['fir'], h: ['Версия 0.8.1', 'Version 0.8.1'], p: ['Новый год в лесу: гирлянды, подарки и медведь в рваной шубе Деда Мороза.', 'New Year in the forest: string lights, presents and a bear in a torn Santa coat.'] },
];
const EN = { feedA: 'Feed', gateH: 'Feed', gateP: 'There is blood, loud sound and flashing images in here.', loud: 'Watch with sound', quiet: 'Without sound', add: 'Post', close: 'Close' };

const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k in e && k !== 'list' ? e[k] = v : e.setAttribute(k, v); e.append(...kids.filter(x => x != null && x !== false)); return e; };
const feed = $('#feed'); let posts = OURS, now = null, sound = false, open = false, who = null, said = 0;
const toast = t => { const b = $('#toast'); ($('#box').open ? $('#box') : document.body).append(b); b.textContent = t; b.hidden = false; clearTimeout(said); said = setTimeout(() => { b.hidden = true; }, 2600); };

// посты
function slide(p) {
  const s = el('article', { className: 'post', id: 'p-' + p.id }), cover = p.cover ?? (p.video ? `feed/${p.video}.jpg` : p.shots ? `img/s_${p.shots[0]}.webp` : p.img);
  const back = el('div', { className: 'back' }); if (cover) back.style.backgroundImage = `url("${cover}")`; s.append(back);
  if (p.video || p.mp4) {
    const v = el('video', { playsInline: true, loop: true, preload: 'none', muted: true }); v.dataset.src = p.mp4 ?? `feed/${p.video}.mp4`; if (cover) v.poster = cover;
    const hit = el('button', { className: 'hit' }), seek = el('input', { type: 'range', className: 'seek', min: 0, max: 1000, value: 0 });
    hit.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.500v15l12.500-7.500z"/></svg>';
    const sign = () => { s.classList.toggle('still', v.paused); hit.setAttribute('aria-label', v.paused ? L('Включить видео', 'Play') : L('Пауза', 'Pause')); }; seek.setAttribute('aria-label', L('Перемотка', 'Seek'));
    v.onplay = v.onpause = sign; sign(); hit.onclick = () => { if (v.paused) { load(v); v.play().catch(() => { }); } else v.pause(); };
    v.ontimeupdate = () => { if (!v.duration) return; const k = v.currentTime / v.duration; seek.value = k * 1000; seek.style.setProperty('--p', k * 100 + '%'); }; seek.oninput = () => { if (v.duration) v.currentTime = seek.value / 1000 * v.duration; };
    s.append(el('div', { className: 'media' }, v, hit, seek));
  } else if (p.shots) {
    s.classList.add('shots-post'); const reel = el('div', { className: 'reel' }, ...p.shots.map(k => el('img', { src: `img/s_${k}.webp`, alt: '', width: 1280, height: 720, loading: 'lazy' }))); s.append(reel);
    if (p.shots.length > 1) {
      const n = el('span', { className: 'plate' }), at = () => Math.round(reel.scrollLeft / reel.clientWidth), show = () => { n.textContent = `${at() + 1} / ${p.shots.length}`; };
      s.turn = d => reel.scrollTo({ left: ((at() + d + p.shots.length) % p.shots.length) * reel.clientWidth, behavior: calm ? 'auto' : 'smooth' });
      n.textContent = `1 / ${p.shots.length}`; reel.onscroll = show;
      const b = (d, t, a) => { const x = el('button', { className: 'plate', textContent: t }); x.setAttribute('aria-label', a); x.onclick = () => s.turn(d); return x; };
      s.append(el('div', { className: 'turn' }, b(-1, '←', L('Предыдущий кадр', 'Previous frame')), n, b(1, '→', L('Следующий кадр', 'Next frame'))));
    }
  } else { s.classList.add('pic'); s.append(el('div', { className: 'media' }, el('img', { src: p.img, alt: '', loading: 'lazy' }))); }
  const go = el('a', { className: 'go', href: p.href, textContent: W(p.go) }); if (p.out) { go.target = '_blank'; go.rel = 'noopener nofollow ugc'; }
  const share = el('button', { className: 'go calm', textContent: L('Поделиться', 'Share') });
  share.onclick = async () => { const url = `${location.origin}${location.pathname}#p-${p.id}`; try { if (navigator.share && matchMedia('(hover: none)').matches) await navigator.share({ url }); else { await navigator.clipboard.writeText(url); toast(L('Ссылка скопирована', 'Link copied')); } } catch { } };
  s.append(el('div', { className: 'info' }, el('p', { className: 'who', textContent: W(p.who) }), p.h && el('h2', { textContent: W(p.h) }), el('p', { textContent: W(p.p) }), el('div', { className: 'acts' }, go, share)));
  return s;
}
const load = v => { if (!v.src) { v.preload = 'auto'; v.src = v.dataset.src; } };
function play(s) {
  now = s; for (const v of $$('#feed video')) if (!s.contains(v)) v.pause();
  const all = $$('.post'), i = all.indexOf(s), v = s.querySelector('video'), next = all[i + 1]?.querySelector('video'); if (next && !calm) load(next);
  all.forEach((x, j) => { const o = x.querySelector('video'); if (o?.src && Math.abs(j - i) > 2) { o.removeAttribute('src'); o.load(); } }); // далёкие видео не держим в памяти
  if (v && open && !calm && !$('dialog[open]')) { load(v); v.muted = !sound; v.play().catch(() => { v.muted = true; v.play().catch(() => { }); }); }
}
const look = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting && e.target !== now) { play(e.target); history.replaceState(null, '', '#' + e.target.id); } }, { root: feed, threshold: .6 });
function draw() {
  const keepAt = now?.id || decodeURIComponent(location.hash.slice(1)); look.disconnect(); now = null; feed.replaceChildren(...posts.map(slide));
  const t = keepAt && document.getElementById(keepAt); if (t) feed.scrollTop = t.offsetTop; $$('.post').forEach(s => look.observe(s));
}
const setSound = on => { sound = on; $('#sound').textContent = on ? L('Звук есть', 'Sound on') : L('Без звука', 'Muted'); $('#sound').setAttribute('aria-pressed', on); const v = now?.querySelector('video'); if (v) v.muted = !on; };
$('#sound').onclick = () => setSound(!sound);
const step = d => { const all = $$('.post'), t = all[all.indexOf(now) + d]; if (t) feed.scrollTo({ top: t.offsetTop, behavior: calm ? 'auto' : 'smooth' }); };
addEventListener('keydown', e => {
  if ($('dialog[open]') || e.target.closest?.('input, textarea, select') || e.metaKey || e.ctrlKey || e.altKey) return;
  const f = { ArrowDown: () => step(1), ArrowUp: () => step(-1), PageDown: () => step(1), PageUp: () => step(-1), ArrowLeft: () => now?.turn?.(-1), ArrowRight: () => now?.turn?.(1), ' ': e.target.closest?.('button, a') ? null : () => now?.querySelector('.hit')?.click() }[e.key];
  if (f) { e.preventDefault(); f(); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) $$('#feed video').forEach(v => v.pause()); else if (now) play(now); });
const enter = on => { open = true; $('#gate').close(); setSound(on); if (now) play(now); feed.focus({ preventScroll: true }); };
$('#loud').onclick = () => enter(true); $('#quiet').onclick = () => enter(false); $('#gate').oncancel = e => { e.preventDefault(); enter(false); };

// окно аккаунта
const box = $('#box'), inside = $('#boxIn'); $('#shut').onclick = () => box.close(); box.onclick = e => { if (e.target === box) box.close(); }; box.onclose = () => { inside.replaceChildren(); if (now) play(now); };
const show = (title, ...kids) => { inside.replaceChildren(el('h2', { id: 'boxH', textContent: title }), ...kids.filter(Boolean)); if (!box.open) { now?.querySelector('video')?.pause(); box.showModal(); } };
const why = e => ({ invalid_credentials: L('Почта или пароль не подходят.', 'Wrong email or password.'), user_already_exists: L('Такая почта уже есть. Войди.', 'This email is already registered. Sign in.'), email_exists: L('Такая почта уже есть. Войди.', 'This email is already registered. Sign in.'), weak_password: L('Пароль слишком простой.', 'The password is too weak.'), email_address_invalid: L('Проверь почту, в ней ошибка.', 'Check the email address.'), otp_expired: L('Код не подходит или устарел.', 'The code is wrong or has expired.'), over_email_send_rate_limit: L('Писем слишком много. Попробуй попозже.', 'Too many emails. Try again later.'), same_password: L('Это старый пароль. Придумай другой.', 'This is the old password. Choose another one.'), over_request_rate_limit: L('Слишком много попыток. Подожди немного.', 'Too many attempts. Wait a little.'), 42501: L('Сначала дождись проверки того, что уже отправлено.', 'Wait until what you already sent is checked.') })[e.code] || (e.said ? e.message : L('Не получилось. Проверь интернет и попробуй ещё раз.', 'That did not work. Check your connection and try again.'));
const oops = (ru, en) => Object.assign(new Error(L(ru, en)), { said: true });
function form(button, fields, act) {
  const err = el('p', { className: 'err', role: 'alert', hidden: true }), b = el('button', { className: 'go', textContent: button }), f = el('form', {}, ...fields, err, el('p', { className: 'acts' }, b));
  f.onsubmit = async e => { e.preventDefault(); b.disabled = true; err.hidden = true; try { await act(new FormData(f)); } catch (x) { err.textContent = why(x); err.hidden = false; } b.disabled = false; }; return f;
}
const field = (label, o, note) => el('label', {}, label, el(o.tag || 'input', { required: true, ...o, tag: undefined }), note && el('small', { textContent: note }));
// у владельца на кнопке видно, сколько игр и постов ждут проверки
const label = () => { $('#me').textContent = !who ? L('Войти', 'Sign in') : who.wait ? L(`Проверить: ${who.wait}`, `To check: ${who.wait}`) : who.nick; };
const ready = async () => { who = cloud.user() ? await cloud.me() : null; if (who?.admin) { const w = await cloud.waiting(); who.wait = w.games.length + w.posts.length; } label(); };
function login(after, fresh = false) {
  const mail = field(L('Почта', 'Email'), { type: 'email', name: 'mail', autocomplete: 'email' }), pass = field(L('Пароль', 'Password'), { type: 'password', name: 'pass', minLength: 8, autocomplete: fresh ? 'new-password' : 'current-password' }, fresh && L('Не меньше 8 знаков. Возьми новый, не от почты.', 'At least 8 characters. Use a new one, not your email password.'));
  const nick = fresh && field(L('Ник', 'Nickname'), { name: 'nick', minLength: 2, maxLength: 24, autocomplete: 'nickname' }, L('Его увидят все. Настоящее имя не пиши.', 'Everyone will see it. Do not use your real name.'));
  const tick = fresh && el('label', { className: 'tick' }, el('input', { type: 'checkbox', required: true }), L('Мне есть 13 лет', 'I am 13 or older'));
  const swap = el('button', { className: 'go calm', type: 'button', textContent: fresh ? L('У меня есть аккаунт', 'I have an account') : L('Создать аккаунт', 'Create an account') }); swap.onclick = () => login(after, !fresh);
  show(fresh ? L('Новый аккаунт', 'New account') : L('Вход', 'Sign in'), form(fresh ? L('Создать', 'Create') : L('Войти', 'Sign in'), [nick, mail, pass, tick].filter(Boolean), async d => {
    const m = d.get('mail').trim(), p = d.get('pass');
    if (fresh) { const n = d.get('nick').trim(); if (!/^[\p{L}\p{N}_ .-]{2,24}$/u.test(n)) throw oops('В нике можно буквы, цифры, пробел, точку и дефис.', 'Use letters, digits, spaces, dots and hyphens in the nickname.'); if (!await cloud.nickFree(n)) throw oops('Этот ник занят.', 'This nickname is taken.'); if (!await cloud.signUp(m, p, n)) return code('signup', m, after); }
    else try { await cloud.signIn(m, p); } catch (e) { if (e.code !== 'email_not_confirmed') throw e; await cloud.sendCode('signup', m); return code('signup', m, after); }
    await ready(); after();
  }), swap, !fresh && act(L('Забыл пароль', 'I forgot my password'), async () => forgot(after), 'go calm'));
}
const forgot = after => show(L('Новый пароль', 'New password'), form(L('Прислать код', 'Send a code'), [field(L('Почта', 'Email'), { type: 'email', name: 'mail', autocomplete: 'email' })], async d => { const m = d.get('mail').trim(); await cloud.sendCode('recovery', m); code('recovery', m, after); }));
// код из письма: при регистрации и когда забыли пароль
function code(type, mail, after) {
  const reset = type === 'recovery'; let passed = false;
  const fields = [field(L('Код из письма', 'Code from the email'), { name: 'code', inputMode: 'numeric', autocomplete: 'one-time-code', pattern: '[0-9 ]{6,12}', maxLength: 12 }), reset && field(L('Новый пароль', 'New password'), { type: 'password', name: 'pass', minLength: 8, autocomplete: 'new-password' }, L('Не меньше 8 знаков.', 'At least 8 characters.'))].filter(Boolean);
  show(L('Код из письма', 'Code from the email'), el('p', { textContent: L(`Отправили код на ${mail}. Если письма нет, загляни в «Спам».`, `We sent a code to ${mail}. If it is not there, check the spam folder.`) }), form(L('Готово', 'Done'), fields, async d => {
    if (!passed) { await cloud.verify(type, mail, d.get('code').replace(/\s/g, '')); passed = true; }
    if (reset) await cloud.setPassword(d.get('pass'));
    await ready(); after();
  }), act(L('Прислать ещё раз', 'Send again'), async () => { await cloud.sendCode(type, mail); toast(L('Код отправлен', 'Code sent')); }, 'go calm'));
}
const STATE = { wait: ['на проверке', 'being checked'], ok: ['одобрено', 'approved'], no: ['отклонено', 'declined'] };
const act = (text, f, cls = 'plate') => { const b = el('button', { className: cls, type: 'button', textContent: text }); b.onclick = async () => { b.disabled = true; try { await f(); } catch (e) { toast(why(e)); } b.disabled = false; }; return b; };
const sure = (text, f) => { let b; return b = act(text, async () => { if (!b.dataset.ask) { b.dataset.ask = 1; b.textContent = L('Точно удалить?', 'Delete for sure?'); return; } await f(); }); };
const view = p => p.kind === 'video' ? el('video', { src: cloud.link(p.media), controls: true, playsInline: true, preload: 'metadata' }) : el('img', { src: cloud.link(p.media), alt: '' });
async function write() {
  if (!cloud.user()) return login(write);
  const games = await cloud.myGames(), ok = games.filter(g => g.status === 'ok');
  const addGame = () => form(L('Отправить игру', 'Send the game'), [field(L('Название игры', 'Game title'), { name: 'title', minLength: 2, maxLength: 60 }), field(L('Ссылка на игру', 'Link to the game'), { type: 'url', name: 'url', pattern: 'https://.*', placeholder: 'https://' }, L('Страница, где её можно скачать или запустить: itch.io, Google Play, Steam, свой сайт.', 'A page where it can be downloaded or played: itch.io, Google Play, Steam, your own site.'))], async d => { await cloud.addGame(d.get('title').trim(), d.get('url').trim()); toast(L('Отправлено на проверку', 'Sent for a check')); await write(); });
  const list = games.length ? el('ul', { className: 'list' }, ...games.map(g => el('li', { textContent: `${g.title}: ${W(STATE[g.status])}` }))) : null;
  if (!ok.length) return show(L('Сначала добавь свою игру', 'Add your game first'), el('p', { textContent: L('Постить могут те, кто выложил хотя бы одну игру. Мы проверим ссылку, и лента откроется.', 'You can post once you have published at least one game. We check the link and then the feed opens for you.') }), list, addGame());
  const more = act(L('Добавить ещё игру', 'Add another game'), () => show(L('Новая игра', 'New game'), list, addGame()), 'go calm');
  show(L('Новый пост', 'New post'), form(L('Отправить', 'Send'), [
    el('label', {}, L('Игра', 'Game'), el('select', { name: 'game' }, ...ok.map(g => el('option', { value: g.id, textContent: g.title })))),
    field(L('Видео или картинка', 'Video or picture'), { type: 'file', name: 'file', accept: 'video/mp4,image/jpeg,image/png,image/webp' }, L('Видео MP4 до 20 МБ.', 'MP4 video up to 20 MB.')),
    field(L('Текст', 'Text'), { tag: 'textarea', name: 'body', maxLength: 300 }),
  ], async d => {
    const f = d.get('file'); if (!/^(video\/mp4|image\/(jpeg|png|webp))$/.test(f.type)) throw oops('Подходят MP4, JPG, PNG и WebP.', 'Use MP4, JPG, PNG or WebP.'); if (f.size > 20971520) throw oops('Файл больше 20 МБ.', 'The file is larger than 20 MB.');
    await cloud.addPost(d.get('game'), d.get('body').trim(), f); box.close(); ready().catch(() => { }); toast(L('Пост отправлен на проверку', 'Your post was sent for a check'));
  }), more);
}
async function room() {
  if (!who) return login(room);
  const mine = await cloud.myPosts(), wait = who.admin ? await cloud.waiting() : null; if (wait) { who.wait = wait.games.length + wait.posts.length; label(); }
  const judge = (what, id, media) => el('p', { className: 'acts' }, act(L('Одобрить', 'Approve'), async () => { await cloud.moderate(what, id, true); await pull(); await room(); }), act(L('Отклонить', 'Decline'), async () => { await cloud.moderate(what, id, false); if (media) await cloud.drop([media]); await room(); }));
  const url = g => el('a', { className: 'link', href: /^https:\/\//.test(g.url) ? g.url : '#', target: '_blank', rel: 'noopener nofollow ugc', textContent: g.url });
  show(who.nick,
    wait && el('h3', { textContent: L('На проверке', 'Waiting for you') }), wait && (wait.games.length + wait.posts.length ? el('ul', { className: 'list' }, ...wait.games.map(g => el('li', {}, `${L('Игра', 'Game')}: ${g.title} (${g.owner.nick})`, url(g), judge('game', g.id))), ...wait.posts.map(p => el('li', {}, `${p.author.nick}, ${p.game?.title}`, view(p), p.body, judge('post', p.id, p.media)))) : el('p', { textContent: L('Пока пусто.', 'Nothing yet.') })),
    el('h3', { textContent: L('Мои посты', 'My posts') }), mine.length ? el('ul', { className: 'list' }, ...mine.map(p => el('li', {}, `${W(STATE[p.status])}: ${p.body}`, el('p', { className: 'acts' }, sure(L('Удалить', 'Delete'), async () => { await cloud.removePost(p); await pull(); await room(); }))))) : el('p', { textContent: L('Ты ещё ничего не выложил.', 'You have not posted anything yet.') }),
    el('p', { className: 'acts' }, act(L('Выйти', 'Sign out'), async () => { await cloud.signOut(); await ready(); box.close(); }), sure(L('Удалить аккаунт', 'Delete account'), async () => { await cloud.removeMe(); await ready(); await pull(); box.close(); toast(L('Аккаунт удалён', 'Account deleted')); })));
}
const tap = f => async () => { try { await f(); } catch (e) { toast(why(e)); } };
$('#add').onclick = tap(write); $('#me').onclick = tap(room);

// чужие посты ставим через один с нашими
async function pull() {
  const theirs = (await cloud.feed()).filter(p => p.game && p.author).map(p => ({ id: 'u-' + p.id, who: `${p.author.nick}, ${p.game.title}`, p: p.body, href: p.game.url, go: ['К игре', 'See the game'], out: true, ...(p.kind === 'video' ? { mp4: cloud.link(p.media) } : { img: cloud.link(p.media) }) }));
  const a = [...OURS], b = [...theirs]; posts = []; while (a.length || b.length) { if (a.length) posts.push(a.shift()); if (b.length) posts.push(b.shift()); } draw();
}
setup(EN, () => { document.title = L('Лента | Dead Tape', 'Feed | Dead Tape'); setSound(sound); if (cloud.on) label(); if (feed.children.length) draw(); });
draw(); $('#gate').showModal();
if (cloud.on) { $('#add').hidden = $('#me').hidden = false; ready().catch(() => { }); pull().catch(() => { }); }
