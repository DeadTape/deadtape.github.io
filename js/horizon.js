import { $, calm, setup, wipes } from './page.js';
setup({
  railNight: 'Day and night', railBones: 'The car\'s skeleton',
  lead: 'Racing on a Japanese mountain road. The car crumples exactly where it was hit, and wet asphalt grips worse than dry.', status: 'The game is still in development, so there is no download yet. Everything on this page was captured in the game itself.',
  nightH: 'Drag, and night falls', nightP: 'The same spot in photo mode. By day you see the mountains, by night only what the headlights reach.', day: 'Day', nightT: 'Night', nightA: 'Line between day and night',
  bonesH: 'There is a real skeleton under the body', bonesP: 'The car is held together by a mesh of points and beams. In a crash the beams bend and snap, and the body crumples with them.', lOk: 'intact beam', lBent: 'bent', lTorn: 'torn off', bonesK: 'In the game, X shows the skeleton and E repairs the car.', body: 'Body', bonesT: 'Skeleton', bonesA: 'Line between body and skeleton',
  cabH: 'The mirrors show what is behind you', cabP: 'The needles show your actual speed and revs, and the screen has a map of the track. Besides the cabin there are four more cameras. Press C to switch.',
  shotsH: 'Mountains, a village and a wet road', s_hz_drive: 'On the road', s_hz_crash: 'After hitting a wall', s_hz_pass: 'The pass', s_hz_paint: 'Reflections on the body', s_hz_track: 'The track from above', s_hz_dash: 'The cabin at night', s_hz_wet: 'Rain at night',
  now1: 'One mountain track and one car.', now2: 'Damage, dents and repairs.', now3: 'Day, night and rain.', now4: 'Five cameras, live mirrors and a photo mode.', next1: 'A garage where you can change everything on the car.', next2: 'Four seasons and weather that changes on its own.', nextP: 'We will post here when you can download it. Until then, try our horror game: its demo is already out.',
  own: 'We made the car, the road and the mountains ourselves in Blender. Sounds: Freesound (CC0). Font: PT Sans, ParaType.'
});

wipes();

// ---------- дождь на первом экране, рисуется, только пока он виден
const c = $('#rain'), x = c.getContext('2d'); let on = false, drops = [], last = 0;
const fit = () => { c.width = c.clientWidth; c.height = c.clientHeight; drops = Array.from({ length: Math.min(170, c.width / 8 | 0) }, () => ({ x: Math.random() * c.width * 1.1, y: Math.random() * c.height, z: .35 + Math.random() * .65 })); };
function rain(n) {
  if (!on) return; const dt = Math.min(.05, (n - last) / 1000); last = n; x.clearRect(0, 0, c.width, c.height);
  for (const d of drops) { d.y += d.z * 1500 * dt; d.x -= d.z * 130 * dt; if (d.y > c.height) { d.y = -60; d.x = Math.random() * c.width * 1.1; } x.strokeStyle = `rgba(205,218,235,${d.z * .26})`; x.lineWidth = d.z * 1.3; x.beginPath(); x.moveTo(d.x, d.y); x.lineTo(d.x + 3.6 * d.z, d.y - 42 * d.z); x.stroke(); }
  requestAnimationFrame(rain);
}
if (!calm) { fit(); addEventListener('resize', fit); new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) { last = performance.now(); requestAnimationFrame(rain); } }).observe(c); }
