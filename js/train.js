import { $, $$, calm, isEn, setup, wipes } from './page.js';
const L = (ru, en) => isEn() ? en : ru;

// пассажиры, билеты и реплики взяты из самой игры
const PEOPLE = [
  { id: 'sokolova', raised: true, human: true, car: 2, seat: 1, name: ['Соколова Нина Павловна', 'Sokolova Nina Pavlovna'], to: ['Воркута', 'Vorkuta'], date: '11.11.1987',
    hi: ['Добрый вечер. Митя спит, не будите, ладно?', 'Good evening. Mitya is asleep, don\'t wake him, all right?'],
    book: [['Соколова Нина Павловна', 'Sokolova Nina Pavlovna'], ['Соколов Дмитрий Андреевич', 'Sokolov Dmitry Andreevich'], null, ['Королёв Геннадий Ильич', 'Korolyov Gennady Ilyich']], first: 1,
    ask: ['Напротив Королёв Геннадий Ильич. Едет до Разъезда 47 км.', 'Opposite me is Korolyov Gennady Ilyich. He is going to the 47 km siding.'],
    good: ['Верно, она человек. Едет с сыном, оба записаны в журнале.', 'Right, she is human. She travels with her son, and both are in the journal.'], bad: ['Зря. Она человек, и вместе с сыном записана в журнале.', 'A mistake. She is human, and she is in the journal together with her son.'] },
  { id: 'ryabov', car: 3, seat: 5, name: ['Рябов Николай Петрович', 'Ryabov Nikolai Petrovich'], to: ['Берёзовка', 'Beryozovka'], date: '10.11.1987',
    hi: ['Пустите. Тут холодно. Пустите.', 'Let me in. It is cold here. Let me in.'],
    book: [['Рябов Николай Петрович', 'Ryabov Nikolai Petrovich'], ['Зуев Антон Павлович', 'Zuev Anton Pavlovich'], ['Ершов Василий Егорович', 'Yershov Vasily Yegorovich'], null], first: 5,
    ask: ['Ершов, сержант. Вот тут сидит. Всегда тут сидит.', 'Yershov, the sergeant. He sits right here. He always sits here.'],
    good: ['Верно, это подменыш. Билет у него на вчерашний поезд.', 'Right, he is a double. His ticket is for yesterday\'s train.'], bad: ['Ты пробил билет подменышу. Билет был на вчерашний поезд.', 'You punched a double\'s ticket. It was for yesterday\'s train.'] },
  { id: 'shumilov', raised: true, cold: true, car: 2, seat: 7, name: ['Шумилов Олег Борисович', 'Shumilov Oleg Borisovich'], to: ['Воркута', 'Vorkuta'], date: '11.11.1987',
    hi: ['Добрый вечер. Билет? Вот. Где-то тут был.', 'Good evening. My ticket? Here. It was here somewhere.'],
    book: [['Фомина Валентина Игоревна', 'Fomina Valentina Igorevna'], null, ['Шумилов Олег Борисович', 'Shumilov Oleg Borisovich'], ['Рогов Матвей Кузьмич', 'Rogov Matvei Kuzmich']], first: 5,
    ask: ['Фомина Валентина Игоревна. Напротив сидит, чаёк пьёт.', 'Fomina Valentina Igorevna. She sits opposite me, drinking tea.'],
    good: ['Верно, это подменыш. Рука у него ледяная и мокрая.', 'Right, he is a double. His hand is ice cold and wet.'], bad: ['Ты пробил билет подменышу. Рука у него была ледяная и мокрая.', 'You punched a double\'s ticket. His hand was ice cold and wet.'] }
];
let who = 0, how = 'ticket', done = null, score = 0, over = false;
const line = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };

function draw() {
  const p = PEOPLE[who], paper = $('#paper'), out = [];
  const lit = how === 'light'; $('#face').src = `img/nt_${p.id}${lit && p.raised ? '_l' : ''}.webp`; $('#face').alt = L(...p.name); $('.desk').classList.toggle('lit', lit && !p.raised);
  $('#count').textContent = L(`Пассажир ${who + 1} из ${PEOPLE.length}`, `Passenger ${who + 1} of ${PEOPLE.length}`); $('#hi').textContent = L(`«${p.hi[0]}»`, `“${p.hi[1]}”`);
  $$('.ways button').forEach(b => b.setAttribute('aria-pressed', b.dataset.way === how));
  if (how === 'ticket') out.push(line('strong', L('Билет', 'Ticket')), line('span', L(`Поезд №87, вагон ${p.car}, место ${p.seat}`, `Train 87, car ${p.car}, seat ${p.seat}`)), line('span', L(...p.name)), line('span', L(`До станции ${p.to[0]}`, `To ${p.to[1]}`)), line('span', L(`Отправление ${p.date}`, `Departure ${p.date}`)), line('small', L('Сегодня 11.11.1987', 'Today is 11.11.1987')));
  if (how === 'book') out.push(line('strong', L('Журнал рассадки', 'Seating journal')), ...p.book.map((n, i) => line('span', `${p.first + i}. ${n ? L(...n) : L('свободно', 'empty')}`)));
  if (how === 'light') out.push(line('p', L('Ты поднимаешь фонарь. За спиной пассажира на стене качается тень.', 'You raise the lantern. A shadow sways on the wall behind the passenger.')));
  if (how === 'ask') out.push(line('p', L('Кто с вами едет в купе?', 'Who is travelling with you?')), line('p', L(`«${p.ask[0]}»`, `“${p.ask[1]}”`), 'said'));
  if (how === 'hand') out.push(line('p', p.cold ? L('Ты берёшь его за руку. Ладонь ледяная и мокрая, с рукава капает.', 'You take his hand. The palm is ice cold and wet, and the sleeve is dripping.') : L('Ты берёшь пассажира за руку. Ладонь тёплая и сухая.', 'You take the passenger\'s hand. The palm is warm and dry.')));
  paper.className = how === 'ticket' || how === 'book' ? 'paper' : 'paper told'; paper.classList.toggle('punched', done === 'yes' && how === 'ticket'); paper.replaceChildren(...out);
  $('#act').hidden = !!done; $('#res').hidden = !done;
  if (done) { const ok = (done === 'yes') === !!p.human; $('#said').textContent = L(...(ok ? p.good : p.bad)); $('#said').className = ok ? 'right' : 'wrong'; $('#more').textContent = who + 1 < PEOPLE.length ? L('Следующий пассажир', 'Next passenger') : L('Проверить всех заново', 'Check everyone again'); }
  $('#sum').textContent = over ? L(`Верных решений: ${score} из ${PEOPLE.length}. В самой игре пассажиров девятнадцать.`, `Right calls: ${score} of ${PEOPLE.length}. The game itself has nineteen passengers.`) : '';
}
$$('.ways button').forEach(b => { b.onclick = () => { how = b.dataset.way; draw(); }; });
const judge = v => { done = v; how = 'ticket'; if ((v === 'yes') === !!PEOPLE[who].human) score++; over = who + 1 === PEOPLE.length; draw(); $('#more').focus({ preventScroll: true }); };
$('#yes').onclick = () => judge('yes'); $('#no').onclick = () => judge('no');
$('#more').onclick = () => { if (over) { who = 0; score = 0; over = false; } else who++; done = null; how = 'ticket'; draw(); $('.ways button').focus({ preventScroll: true }); };
for (const p of PEOPLE) for (const s of p.raised ? ['', '_l'] : ['']) new Image().src = `img/nt_${p.id}${s}.webp`;

setup({
  railLight: 'Lantern light', railCheck: 'Check the tickets', railTwo: 'Two times',
  h1: 'Night Train 2', sub: 'The Unnumbered Car', lead: 'It is 1987, and train 87 is on its way to a crash. You are the attendant. Check the tickets, look for your missing husband and don\'t trust every passenger.', play: 'Check the tickets', status: 'The game is still in development, so there is no download yet. The pictures on this page were captured in the game and slightly brightened.',
  lightH: 'Raise the lantern to see the shadow', lightP: 'You have only one lantern. Held low, it lights the floor. Raised, it shows the face and the wall behind.', lightQ: 'A living person has a shadow. A double may not.', down: 'Lantern low', up: 'Lantern raised', lightA: 'Line between the lowered and the raised lantern',
  checkH: 'Someone in this car is not human', checkP: 'Every double has one mistake. Check the passenger in any way you like, then decide whether to punch the ticket.', w1: 'Ticket', w2: 'Journal', w3: 'Raise the lantern', w4: 'Ask', w5: 'Take the hand', waysA: 'Ways to check', yes: 'Punch the ticket', no: 'Don\'t punch',
  twoH: 'One car, two times', y1: '1987', y1p: 'Attendant Katya walks through the train, checks tickets against the journal and looks for her husband.', y2: 'Now', y2p: 'The hero of the first game stands at the door of the same car. He has time for only one check: papers, looks or questions.',
  shotsH: 'The light reaches only a few steps', s_nt_kupe: 'Compartment for two', s_nt_gangway: 'Between the cars', s_nt_aisle: 'Open sleeper car', s_nt_check: 'Ticket check (Russian interface)', s_nt_empty: 'Empty compartment', s_nt_katya: 'The attendant\'s compartment', s_nt_last: 'The last door',
  now1: 'You can walk the train from one end to the other.', now2: 'Nineteen passengers, and some of them are doubles.', now3: 'Checks in 1987 and at the door today.', next1: 'Chases and hiding.', next2: 'A story in chapters with three endings.', next3: 'Voices in Russian and English.', nextP: 'We will post here when you can download it. Until then, try our other horror game: its demo is already out.',
  own: 'We made the train cars ourselves in Blender. People: MakeHuman (CC0). Textures: Poly Haven (CC0). Font: PT Sans, ParaType.'
}, () => { document.title = L('Ночной Поезд 2 | Dead Tape', 'Night Train 2 | Dead Tape'); draw(); });
wipes();

// ---------- пыль в луче фонаря и свет столбов, которые проносятся за окном; рисуется, только пока видно
const c = $('#dust'), x = c.getContext('2d'); let on = false, motes = [], last = 0, t = 3;
const fit = () => { c.width = c.clientWidth; c.height = c.clientHeight; motes = Array.from({ length: Math.min(90, c.width / 14 | 0) }, () => ({ x: Math.random(), y: Math.random(), z: .3 + Math.random() * .7, p: Math.random() * 7 })); };
function dust(n) {
  if (!on) return; const dt = Math.min(.05, (n - last) / 1000), w = c.width, h = c.height; last = n; t += dt; x.clearRect(0, 0, w, h);
  const k = (t % 5.5) / 1.5; // столб: полтора секунды света, потом темно
  if (k < 1) { const cx = w * (1.25 - 1.5 * k), g = x.createLinearGradient(cx - w * .22, 0, cx + w * .22, h * .25); g.addColorStop(0, 'rgba(255,196,120,0)'); g.addColorStop(.5, `rgba(255,196,120,${.17 * Math.sin(k * Math.PI)})`); g.addColorStop(1, 'rgba(255,196,120,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
  for (const d of motes) { d.x = (d.x + dt * .012 * d.z + 1) % 1; d.y = (d.y - dt * .016 * d.z + 1) % 1; const X = d.x * w + Math.sin(t * .6 + d.p) * 14, Y = d.y * h, near = Math.max(.12, 1 - Math.hypot(X - w * .28, Y - h * .8) / (w * .5)); x.fillStyle = `rgba(255,214,160,${near * d.z * .75})`; x.beginPath(); x.arc(X, Y, d.z * 1.7, 0, 7); x.fill(); }
  requestAnimationFrame(dust);
}
if (calm) document.body.classList.add('still');
else { fit(); addEventListener('resize', fit); new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) { last = performance.now(); requestAnimationFrame(dust); } }).observe(c); }
