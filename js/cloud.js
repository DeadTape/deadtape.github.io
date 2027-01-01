// Аккаунты и чужие посты лежат в Supabase. Оба значения открытые: что кому можно, решают правила в самой базе (файл «база.sql»).
let HOST = 'https://ivrjwkcngrivetqhtccl.supabase.co', KEY = 'sb_publishable_xcvfDpdd-Bu5yPdZ3V2rpw_Ir2SHpok';
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) try { ({ HOST, KEY } = { HOST, KEY, ...JSON.parse(localStorage.dtCloud || '{}') }); } catch { } // проверка на своём компьютере
export const on = !!HOST;
let ses = null; try { ses = JSON.parse(localStorage.dtSession || 'null'); } catch { }
export const user = () => ses?.user ?? null;
const keep = s => { ses = s?.access_token ? { access_token: s.access_token, refresh_token: s.refresh_token, until: Date.now() + s.expires_in * 1000, user: { id: s.user.id } } : null; try { ses ? localStorage.dtSession = JSON.stringify(ses) : localStorage.removeItem('dtSession'); } catch { } };

async function call(path, { method = 'GET', body, type = 'application/json', raw, head } = {}) {
  const r = await fetch(HOST + path, { method, headers: { apikey: KEY, Authorization: `Bearer ${ses?.access_token || KEY}`, ...(body && { 'Content-Type': type }), ...head }, body: raw ? body : body && JSON.stringify(body) });
  const t = await r.text(); let d = null; try { d = t ? JSON.parse(t) : null; } catch { }
  if (!r.ok) throw Object.assign(new Error(d?.msg || d?.message || r.status), { code: d?.error_code || d?.code || '', status: r.status });
  return d;
}
let fresh = null;
async function api(path, o) {
  if (ses && ses.until < Date.now() + 60000) { // пропуск живёт час, потом меняем на новый
    fresh ??= call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: ses.refresh_token } }).then(keep, e => { if (e.status >= 400 && e.status < 500) keep(null); else throw e; }).finally(() => { fresh = null; });
    await fresh;
  }
  return call(path, o);
}
const rest = (p, o) => api('/rest/v1/' + p, o), rpc = (f, body = {}) => rest('rpc/' + f, { method: 'POST', body });
const quiet = { Prefer: 'return=minimal' };

// когда почту надо подтвердить, вход не открывается сразу: на почту приходит код, его проверяет verify
export const signUp = async (email, password, nick) => { const s = await call('/auth/v1/signup', { method: 'POST', body: { email, password, data: { nick } } }); if (!s.access_token && s.identities?.length === 0) throw Object.assign(new Error('exists'), { code: 'user_already_exists' }); keep(s); return !!ses; };
export const verify = async (type, email, token) => keep(await call('/auth/v1/verify', { method: 'POST', body: { type, email, token } }));
export const sendCode = (type, email) => type === 'signup' ? call('/auth/v1/resend', { method: 'POST', body: { type, email } }) : call('/auth/v1/recover', { method: 'POST', body: { email } });
export const setPassword = password => api('/auth/v1/user', { method: 'PUT', body: { password } });
export const signIn = async (email, password) => keep(await call('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } }));
export const signOut = async () => { try { await api('/auth/v1/logout', { method: 'POST' }); } catch { } keep(null); };
export const nickFree = nick => rpc('nick_free', { n: nick });
export const me = async () => { const [p, admin] = await Promise.all([rest('profiles?select=nick&id=eq.' + user().id), rpc('is_admin')]); return { nick: p[0]?.nick ?? '', admin }; };

const POST = 'id,body,media,kind,status,created_at,author:profiles(nick),game:games(title,url)';
export const feed = () => rest(`posts?select=${POST}&status=eq.ok&order=created_at.desc&limit=60`);
export const myPosts = () => rest(`posts?select=${POST}&author=eq.${user().id}&order=created_at.desc`);
export const myGames = () => rest(`games?select=id,title,url,status&owner=eq.${user().id}&order=created_at`);
export const waiting = async () => { const [games, posts] = await Promise.all([rest('games?select=id,title,url,owner:profiles(nick)&status=eq.wait&order=created_at'), rest(`posts?select=${POST}&status=eq.wait&order=created_at`)]); return { games, posts }; };
export const addGame = (title, url) => rest('games', { method: 'POST', head: quiet, body: { title, url } });
export const moderate = (what, item, yes) => rpc('moderate', { what, item, yes });
export const link = media => `${HOST}/storage/v1/object/public/media/${media}`;
export const drop = files => files.length && api('/storage/v1/object/media', { method: 'DELETE', body: { prefixes: files } });
export const removePost = async p => { await rest('posts?id=eq.' + p.id, { method: 'DELETE', head: quiet }); try { await drop([p.media]); } catch { } };
export const removeMe = async () => { await drop((await myPosts()).map(p => p.media)); await rpc('delete_me'); keep(null); };

// картинку перерисовываем: она становится меньше, и из неё пропадают место и время съёмки
async function shrink(file) {
  const b = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob(x => x ? ok(x) : no(new Error('image')), 'image/jpeg', .86));
}
export async function addPost(game, body, file) {
  const kind = file.type === 'video/mp4' ? 'video' : 'image', data = kind === 'video' ? file : await shrink(file);
  const media = `${user().id}/${crypto.randomUUID()}.${kind === 'video' ? 'mp4' : 'jpg'}`;
  await api('/storage/v1/object/media/' + media, { method: 'POST', body: data, raw: true, type: kind === 'video' ? 'video/mp4' : 'image/jpeg' });
  try { await rest('posts', { method: 'POST', head: quiet, body: { game, body, media, kind } }); } catch (e) { try { await drop([media]); } catch { } throw e; }
}
