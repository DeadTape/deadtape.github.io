// Английские тексты. Русские стоят прямо в index.html и берутся оттуда.
export const EN = {
  title: 'Family Vacation', skip: 'Skip to the game', place: 'Winter forest', charge: 'Battery', soundOff: 'Turn sound on', soundOn: 'Turn sound off',
  lead: 'A first-person horror about a night drive through a blizzard. You are on your way to your family, and the bear in the forest is not asleep.',
  watch: 'Watch the trailer', status: 'In development. Coming to Mac first, then Android.',
  foundH: 'There he is', foundP: 'The game works the same way. After you die you rewind the tape of your own drive, find him before he finds you, and earn a clue on how to survive.',
  hint: 'Find the bear and click him', spot: 'A bear among the firs',
  rideH: 'Reach the house by the lake before dawn', rideP1: 'The road splits, and on every branch he behaves differently: he waits, he chases, or he just stands and stares. Light, engine noise and footsteps draw him in.',
  rideP2: 'When the forest suddenly goes silent, he is already close. And if you take the same road twice, he will be waiting somewhere else.',
  radioH: 'Mom is talking on the radio. Sometimes it is no longer her', radioP: 'On the family channel she tells you how to survive. He speaks on the same frequency.',
  north: 'North Radio', home: 'Family channel', who: 'Who was that?', mom: 'Mom', notMom: 'Not Mom',
  tapesH: 'See a television playing by the road? Do not leave your car', tapesP: 'That is what the announcer says. But the television plays the tapes of those who drove here before you.', tape: 'Tape', tapesA: 'Tapes',
  notesH: 'He can write to your computer. If you let him', notesP: 'Before the game starts you choose where the bear may leave notes. He only creates new files, twelve at most, and never touches yours.',
  where: 'Where may he leave files?', wAll: 'Whole PC', wDesk: 'Desktop', wDir: 'Chosen folder', wNo: 'Not allowed',
  n1h: 'how many of us are in the car.txt', n1p: 'One. Two. Three. Four.\nThe tape shows five.', n2h: 'quiet.txt', n2p: 'When you are silent, I leave.\nNot for long.', n3h: 'house by the lake.txt', n3p: 'It is dark there.\nI have already come in.',
  none: 'There will be no notes. He will still come in person.',
  endH: 'He was here from the very start', endP: 'You drove past him on the very first screen.', endP2: 'You spotted him right away. Most people drive past.', endQ: 'I was on the tape before. Look again.', rewind: 'Rewind',
  warn: 'The game contains blood, loud sounds and sudden scares.', credits: 'Sounds: Freesound (CC0). Trees and textures: Poly Haven (CC0). Typeface: PT Sans, ParaType.',
  trH: 'The trailer has blood, roaring and flickering static', trP: '11 seconds. Better with sound.', play: 'Play', close: 'Close',
  right: 'Correct. Listen closely: under a lie you can hear a growl.', rightMom: 'Correct, that was her. There is no growl under her voice.', wrong: 'It was him. You would have already left the car.', wrongMom: 'It was her. You would have ignored good advice.'
};
export const RU = { title: 'Семейный Отпуск', soundOn: 'Выключить звук', endP2: 'Ты заметил его сразу. Обычно проезжают мимо.',
  right: 'Верно. Прислушайся: у неправды под голосом слышен рык.', rightMom: 'Верно, это она. Под её голосом рыка нет.', wrong: 'Это был он. Ты бы уже вышел из машины.', wrongMom: 'Это была она. Ты бы не послушал верный совет.' };
// Реплики из игры: русский, английский
export const LINES = {
  rn0: ['Говорит Северное радио. Двадцать три часа сорок пять минут. В лесном районе минус восемнадцать, метель.', 'This is North Radio. It is 23:45. In the forest district it is minus eighteen, with a blizzard.'],
  rn1: ['Водителей просят не останавливаться на лесной дороге. Связь с двумя машинами потеряна.', 'Drivers are asked not to stop on the forest road. Contact with two cars has been lost.'],
  rn2: ['Если вы видите на обочине включённый телевизор, не выходите из машины.', 'If you see a television playing by the road, do not leave your car.'],
  rn3: ['Повторяем. Медведь не спит. Это не ошибка диктора. Медведь не спит.', 'We repeat. The bear is not asleep. This is not a mistake. The bear is not asleep.'],
  home_t: ['Это мама. Мы уже дома, чай на столе. Езжай потихоньку и нигде не выходи.', 'It is Mom. We are home, the tea is ready. Drive slowly and do not get out anywhere.'],
  home_l: ['Это мама. Не бойся. Останови машину и выйди, я тебя встречу.', 'It is Mom. Do not be afraid. Stop the car and get out, I will meet you.'],
  fork_t: ['Слушай внимательно. Слева он ждёт. Справа он нападает. Другой дороги нет.', 'Listen carefully. On the left he waits. On the right he attacks. There is no other road.'],
  fork_l: ['Не бойся, поезжай налево. Слева никого нет. Там совсем никого нет.', 'Do not be afraid, go left. There is nobody on the left. Nobody at all.'],
  c0a: ['Двадцать третье декабря. Мы с Костей идём к озеру пешком, машина заглохла.', 'December twenty-third. Kostya and I are walking to the lake, the car died.'],
  c0b: ['Костя, стой. Слышишь? Ветер есть, а лес молчит.', 'Kostya, stop. Do you hear it? There is wind, but the forest is silent.'],
  c0c: ['Костя? Костя, это ты там стоишь?', 'Kostya? Kostya, is that you standing there?'],
  c1a: ['Говорит лесник Гордей Тихонов. Сижу в засаде третью ночь.', 'Forester Gordey Tikhonov speaking. Third night in the hide.'],
  c1b: ['Вот он. Ест и слушает. На мотор только голову поднял, а на стартёр пошёл сразу.', 'There he is. Eating and listening. He only raised his head at an engine, but the starter brought him at once.'],
  c2a: ['Пап, он бежит рядом с нами. Пап, он смотрит в окно.', 'Dad, he is running next to us. Dad, he is looking in the window.'],
  c2c: ['Он упал! Пап, он упал! Он опять встал.', 'He fell! Dad, he fell! He got up again.'],
  c3a: ['Меня зовут Марат Ильясов. Если нашли кассету, значит, машину я не завёл.', 'My name is Marat Ilyasov. If you found this tape, I never got the car started.'],
  c3b: ['Пока я на него смотрю, он стоит. Просто стоит. Глаза уже болят.', 'While I look at him, he stands still. He just stands. My eyes hurt already.'],
  c3c: ['Я моргнул.', 'I blinked.']
};
export const TAPES = [['c0a', 'c0b', 'c0c'], ['c1a', 'c1b'], ['c2a', 'c2c'], ['c3a', 'c3b', 'c3c']];
