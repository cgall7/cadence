import { dateObject } from './civil-date.ts';
import { plan, shiftTrainingDate, type DaybookRecords } from './daybook.ts';
import { adventStart, journeyYear, yearPart, type Chapter } from './journey.ts';
import { christmasFeasts, easterSunday, liturgicalSeasonForDate, seasonNames } from './liturgical-season.ts';

// Original prayers inspired by the cited passages. The references are for
// further meditation, not a claim that a text is the day's Mass reading.
type Painting =
  | 'oratory' | 'galilee' | 'gethsemane' | 'calvary' | 'nativity' | 'gifts' | 'magi'
  | 'garden-dawn' | 'risen' | 'emmaus' | 'at-the-door' | 'annunciation' | 'visitation'
  | 'shepherd' | 'loaves' | 'pentecost' | 'scene-lent' | 'advent-road' | 'lavender' | 'scene-christmas';
type Prayer = { title: string; invitation: string; words: string; reference: string; art: Painting };
const prayer = (title: string, invitation: string, words: string, reference: string, art: Painting = 'oratory'): Prayer =>
  ({ title, invitation, words, reference, art });

// Each stop has a weekly rhythm, Sunday first. Particular days below have
// their own prayer, including each of the three days of the Triduum.
const rhythm = {
  advent: [
    prayer('Keep watch', 'Listen for the quietest sound in the room.',
      'Come, Lord Jesus. Wake me to the sound of someone who needs me today.', 'Mark 13:33–37', 'advent-road'),
    prayer('Make room', 'Offer Jesus one thing crowding your thoughts.',
      'Jesus, I have filled this day to the edges. Make a little room in me to welcome you.', 'Luke 2:6–7', 'at-the-door'),
    prayer('A patient heart', 'Name something you are tired of waiting for.',
      'Lord, you know how long this has been. Stay beside me while I wait.', 'Psalm 130:5–6', 'shepherd'),
    prayer('A little light', 'Think of someone going through a dark time.',
      'Christ, shine your light on the person I hold before you. Show me how to be near them.', 'Isaiah 9:1–2'),
    prayer('Mary’s yes', 'Bring one uncertain decision to God.',
      'Mary, pray for me. Help me trust your Son enough to say yes to the next small thing.', 'Luke 1:26–38', 'annunciation'),
    prayer('Straighten the path', 'Name one habit that gets in the way of love.',
      'Lord, help me put down what keeps me from you. Open a path between me and my neighbor.', 'Luke 3:4–6', 'advent-road'),
    prayer('A visit with Mary', 'Picture someone who would be glad to see you.',
      'Jesus, give me the eagerness of Mary on the road to Elizabeth. Help me bring joy when I arrive.', 'Luke 1:39–45', 'visitation'),
  ],
  christmas: [
    prayer('At the manger', 'Picture the child asleep in the straw.',
      'Jesus, you came close enough to hold. Teach me to receive your love with open hands.', 'Luke 2:7', 'nativity'),
    prayer('A place at home', 'Pray for someone spending this season alone.',
      'Jesus, who knew the warmth of a family, draw near to the person I name. Help me make them welcome.', 'Luke 2:16', 'at-the-door'),
    prayer('A gift of time', 'Think of someone you often hurry past.',
      'Jesus, let me give this person the gift of my attention. Help me put everything else down.', 'Matthew 2:11', 'gifts'),
    prayer('A quiet treasure', 'Recall a moment you would like to keep.',
      'Lord, help me hold this memory as Mary held your first days. Let it warm me when life grows hard.', 'Luke 2:19', 'nativity'),
    prayer('Peace on earth', 'Name a place that longs for peace.',
      'Prince of Peace, be with the people who live there. Give those who lead them courage to make peace.', 'Luke 2:13–14', 'magi'),
    prayer('Shelter', 'Pray for a family far from home.',
      'Jesus, Mary and Joseph, you knew the road to safety. Stay close to families on that road tonight.', 'Matthew 2:13–15', 'nativity'),
    prayer('Good news', 'Recall a kindness you could tell someone about.',
      'Jesus, give me the joy of the shepherds. Let my words carry a little of your goodness into the world.', 'Luke 2:17–20', 'scene-christmas'),
  ],
  winter: [
    prayer('Come and see', 'Tell Jesus what you are looking for.',
      'Jesus, you welcomed the first disciples with a question. Let me be honest with you about what I seek.', 'John 1:35–39', 'shepherd'),
    prayer('By the shore', 'Picture Jesus meeting you at work.',
      'Jesus, meet me in the middle of an ordinary task. Help me hear you call my name.', 'Mark 1:16–20', 'galilee'),
    prayer('Listen closely', 'Make a little silence before the next task.',
      'Lord, quiet the voice that thinks it already knows the answer. I am listening.', '1 Samuel 3:9–10', 'oratory'),
    prayer('A friend in need', 'Bring a friend’s worry to Jesus.',
      'Jesus, you saw the faith of friends who opened a roof. Take the worry I carry for my friend.', 'Mark 2:1–5', 'galilee'),
    prayer('A seat for you', 'Remember someone who made you feel welcome.',
      'Jesus, thank you for the seat they saved for me. Open my eyes to someone standing at the edge.', 'Mark 2:15–17', 'emmaus'),
    prayer('Ask for help', 'Say what you need in a few honest words.',
      'Jesus, you stopped when Bartimaeus called. I trust you with the need I have just named.', 'Mark 10:46–52', 'galilee'),
    prayer('Before the noise', 'Offer the next few quiet moments to God.',
      'Jesus, you made time to be alone with your Father. Let me rest here with you.', 'Mark 1:35', 'scene-lent'),
  ],
  lent: [
    prayer('Come home', 'Tell God where you have felt far away.',
      'Father, I am turning toward home. Help me believe you are already coming out to meet me.', 'Luke 15:17–24', 'shepherd'),
    prayer('Hidden kindness', 'Imagine doing one good thing in secret.',
      'Father, you see what no one else sees. Give me the freedom to do good without needing praise.', 'Matthew 6:1–4', 'oratory'),
    prayer('A clean heart', 'Name one thing you wish you had done differently.',
      'God of mercy, forgive me. Give me a clean heart and the courage to repair what I can.', 'Psalm 51:12', 'gethsemane'),
    prayer('Room for hunger', 'Name a longing beneath a familiar distraction.',
      'Jesus, you know what I reach for when I am restless. Help me turn to you with that longing.', 'Matthew 4:1–4', 'scene-lent'),
    prayer('A neighbor’s need', 'Think of someone struggling to make ends meet.',
      'Jesus, help me recognize you in this neighbor. Show me something I can share.', 'Matthew 25:35–40', 'loaves'),
    prayer('Carry the cross', 'Hold someone’s suffering before Christ.',
      'Jesus, Simon walked beside you. Help me carry a little of the weight this person bears.', 'Luke 23:26', 'calvary'),
    prayer('An open hand', 'Relax your grip and name a hurt you still carry.',
      'Lord, be gentle with the hurt I bring you. Help me take one safe step toward forgiveness.', 'Matthew 6:12', 'galilee'),
  ],
  easter: [
    prayer('At the table', 'Recall a meal where you felt loved.',
      'Risen Jesus, open my eyes as you did at Emmaus. Help me recognize you in the breaking of bread.', 'Luke 24:28–35', 'emmaus'),
    prayer('Called by name', 'Imagine hearing Jesus speak your name in the garden.',
      'Jesus, you called Mary through her tears. Let the sound of my name remind me that you know me too.', 'John 20:14–16', 'risen'),
    prayer('Doors open', 'Bring a fear into the room with Jesus.',
      'Risen Lord, you came through locked doors with a word of peace. Come into this fear and stay with me.', 'John 20:19–21', 'risen'),
    prayer('New life', 'Name a small sign of life you noticed today.',
      'Jesus, thank you for this glimpse of new life. Give me eyes for what is beginning to grow.', '2 Corinthians 5:17', 'garden-dawn'),
    prayer('Breakfast by the sea', 'Think of someone who could use a warm meal.',
      'Jesus, you had bread and a fire ready for your friends. Show me who might need a place at my table.', 'John 21:9–13', 'loaves'),
    prayer('Another chance', 'Tell Jesus where you need a fresh start.',
      'Jesus, you trusted Peter again after he failed you. Help me start again with one act of love.', 'John 21:15–17', 'oratory'),
    prayer('Share the joy', 'Think of someone who needs some good news.',
      'Risen Jesus, give me the courage of Mary Magdalene. Help me speak of the hope you have given me.', 'John 20:17–18', 'risen'),
  ],
  summer: [
    prayer('A day of rest', 'Let a task wait for a moment. Notice your breath.',
      'Jesus, you invited your friends to rest. Help me receive this quiet moment as a gift.', 'Mark 6:30–32', 'shepherd'),
    prayer('Daily bread', 'Recall the hands that helped prepare your last meal.',
      'Father, thank you for the hands behind my daily bread. Give those who feed me what they need today.', 'Matthew 6:11', 'loaves'),
    prayer('The small seed', 'Name something good that is just beginning.',
      'Lord, help me care for this small beginning. Give it time to grow, even when I cannot see the change.', 'Mark 4:26–32', 'galilee'),
    prayer('Along the road', 'Bring to mind a person you find easy to overlook.',
      'Jesus, stop me when I am tempted to pass by. Give me a heart that moves toward my neighbor.', 'Luke 10:30–37'),
    prayer('The lilies', 'Look for one small detail of beauty around you.',
      'Father, you clothe the wildflowers. Help me trust you with one worry about tomorrow.', 'Matthew 6:28–34', 'lavender'),
    prayer('Enough to share', 'Name one gift you could put at someone’s service.',
      'Jesus, I bring you the little I have. Use it to feed a hunger I may never see.', 'John 6:5–13', 'loaves'),
    prayer('A quiet place', 'Put the day’s noise aside for a breath.',
      'Jesus, stay beside me in this quiet place. Let your peace travel with me when I leave.', 'Luke 5:16', 'lavender'),
  ],
  michael: [
    prayer('Take courage', 'Name one thing you are afraid to face.',
      'Lord, when the wind rises, keep my eyes on you. Reach out your hand when I begin to sink.', 'Matthew 14:27–31', 'galilee'),
    prayer('A gentle word', 'Recall a conversation headed toward an argument.',
      'Holy Spirit, help me speak the truth gently. Give me the patience to hear the other person out.', 'Proverbs 15:1', 'visitation'),
    prayer('Stand for someone', 'Pray for a person whose voice goes unheard.',
      'God of justice, give me courage to stand beside this person and listen to what they need.', 'Proverbs 31:8–9', 'shepherd'),
    prayer('Watch over us', 'Name a loved one you cannot be with today.',
      'Lord, send your angels to guard the person I love. Help me entrust them to your care.', 'Psalm 91:11–12', 'annunciation'),
    prayer('Strength for today', 'Tell God where you feel stretched too thin.',
      'Lord, you give strength to the weary. Help me receive the help I need today.', 'Isaiah 40:28–31', 'gethsemane'),
    prayer('Choose peace', 'Name a place in your life where tension lingers.',
      'Jesus, teach me to make peace there. Give me the humility to take the first small step.', 'Matthew 5:9'),
    prayer('A steady heart', 'Bring one hard choice into the light.',
      'Lord, steady my heart. Give me wisdom to see what is right and courage to follow through.', 'Psalm 27:1, 14', 'galilee'),
  ],
  autumn: [
    prayer('Gather the good', 'Recall a small grace from the past week.',
      'Father, thank you for this moment of grace. Help me carry it into a new week.', 'Psalm 103:1–5'),
    prayer('A grateful heart', 'Name someone whose help you took for granted.',
      'Lord, thank you for the good this person did. Help me find words to tell them what it meant.', 'Luke 17:15–19', 'galilee'),
    prayer('Letting go', 'Name one thing beyond your control.',
      'Father, I place it in your hands. Show me what is mine to do and help me leave the rest with you.', '1 Peter 5:7', 'lavender'),
    prayer('A faithful witness', 'Remember someone who taught you how to pray.',
      'Jesus, thank you for the faith they shared. Let my life encourage someone as theirs encouraged me.', 'Hebrews 12:1–2', 'shepherd'),
    prayer('A full measure', 'Picture a small way you could be generous.',
      'Lord, you have given me so much. Help me give freely when the moment comes.', 'Luke 6:38', 'loaves'),
    prayer('Remember with love', 'Bring to mind someone you miss.',
      'Jesus, you wept for your friend. Hold the person I miss in your love, and stay with me in my grief.', 'John 11:32–36', 'gethsemane'),
    prayer('Look back', 'Where did you feel close to God this week?',
      'Lord, help me see where you walked beside me. Stay with me as the evening comes.', 'Luke 24:29–32', 'emmaus'),
  ],
} satisfies Record<Exclude<Chapter['part'], 'triduum'>, Prayer[]>;

const triduum = [
  prayer('At the basin', 'Picture Jesus kneeling to wash his friends’ feet.',
    'Jesus, you took a towel and knelt before your friends. Give me the humility to serve the person nearest me.', 'John 13:3–15', 'gethsemane'),
  prayer('At the cross', 'Stay a moment with Mary at the foot of the cross.',
    'Jesus, you loved us to the end. Let me stay here with you in silence.', 'John 19:25–30', 'calvary'),
  prayer('Keep vigil', 'Bring an unanswered prayer to the quiet of the tomb.',
    'Jesus, I cannot see what comes next. Keep hope alive in me while I wait.', 'Luke 23:50–56'),
];

const day = 86_400_000;

export function dailyPrayer(date: string): Prayer {
  const part = yearPart(date);
  const when = dateObject(date);
  const year = when.getUTCFullYear();
  const time = when.getTime();
  if (part === 'advent') {
    const index = (time - Date.parse(adventStart(year))) / day;
    if (index === 14) return prayer('A spark of joy', 'Pray for someone who finds this season hard.',
      'Lord Jesus, you are near. Be close to the person I have named. Help me bring a little light into their day.', 'Philippians 4:4–7');
    if (date.endsWith('-12-24')) return prayer('At the door', 'Picture a traveler knocking at your door tonight.',
      'Come, Lord Jesus. When you arrive in someone I did not expect, help me open the door.', 'Luke 2:4–7', 'at-the-door');
  }
  if (part === 'christmas') {
    const { epiphany, baptism } = christmasFeasts(year);
    if (date.endsWith('-12-25')) return prayer('Welcome, Jesus', 'Stay a moment beside Mary and the newborn Jesus.',
      'Jesus, today you came to us as a child. Make my heart a home for you and my home a place of welcome.', 'Luke 2:6–20', 'nativity');
    if (date.endsWith('-01-01')) return prayer('With Mary', 'Place the year ahead in God’s hands.',
      'Mary, Mother of God, pray for me as this year begins. Teach me to treasure the days I am given.', 'Luke 2:16–21', 'nativity');
    if (time === epiphany) return prayer('Follow the star', 'What gift would you lay before the child?',
      'Jesus, you led the Magi to your door. Take the gift I bring and guide my steps home.', 'Matthew 2:9–12', 'gifts');
    if (time === baptism) return prayer('At the Jordan', 'Imagine standing at the water’s edge with Jesus.',
      'Father, remind me that I am loved. Let your Spirit guide the way I treat your children today.', 'Mark 1:9–11', 'galilee');
  }
  if (part === 'triduum') return triduum[when.getUTCDay() - 4];
  if (part === 'lent' || part === 'easter') {
    const distance = (time - easterSunday(year)) / day;
    if (distance === -46) return prayer('Return to me', 'Name one thing you want to bring back to God this Lent.',
      'Lord, I bring you my whole heart, even the parts I would rather hide. Help me begin again today.', 'Joel 2:12–13', 'gethsemane');
    if (distance === -7) return prayer('Walk with Jesus', 'Picture the palms laid on the road before Jesus.',
      'Jesus, walk beside me this Holy Week. Give me the courage to stay with you when the crowd falls silent.', 'Mark 11:7–10', 'gethsemane');
    if (distance === 0) return prayer('He is risen', 'Stand with the women in the first light of Easter.',
      'Risen Jesus, the stone has been rolled away. Let the joy of your Resurrection reach the places where I have lost hope. Alleluia!', 'Luke 24:1–9', 'garden-dawn');
    if (distance === 7) return prayer('Divine Mercy', 'Name a place in your life where you need mercy.',
      'Jesus, I trust in you. Let the peace you brought to Thomas reach my doubts today.', 'John 20:24–29', 'risen');
    if (distance === 21) return prayer('The Good Shepherd', 'Picture the shepherd calling you by name.',
      'Jesus, help me hear your voice among the many voices of this day. Lead me close to someone who feels lost.', 'John 10:3–4, 11–15', 'shepherd');
    if (distance === 49) return prayer('Come, Holy Spirit', 'Name someone you struggle to understand.',
      'Holy Spirit, you helped strangers hear good news in their own languages. Teach me to listen with love.', 'Acts 2:1–11', 'pentecost');
  }
  if (part === 'autumn' && time === Date.parse(adventStart(year)) - 7 * day) {
    return prayer('Christ the King', 'Think of one person whose need you can meet.',
      'Jesus, my King, help me recognize you in the hungry, the stranger and the sick. Let my hands serve you.', 'Matthew 25:34–40', 'galilee');
  }
  return rhythm[part][when.getUTCDay()];
}

// Movement follows a weekday cycle. A seasonal prayer can be previewed
// from seven days before the start of its chapter, just like Journey.
export function prayerReleased(date: string, today: string) {
  const horizon = shiftTrainingDate(today, 7);
  return !horizon || date <= horizon ||
    (journeyYear(date) === journeyYear(horizon) && yearPart(date) === yearPart(horizon));
}

export function trainingDay(records: DaybookRecords, date: string, today = date) {
  const movement = plan(date);
  const physical = date <= today && Boolean(records.days[date]?.checks.movement);
  const spiritual = date <= today && Boolean(records.prayers?.[date]);
  const visit = prayerReleased(date, today) ? dailyPrayer(date) :
    prayer('Prayer coming soon', 'Preview this prayer a week before the season begins.', '', '');
  return {
    movement, art: movement.guide.art, ideas: movement.guide, prayer: visit,
    season: seasonNames[liturgicalSeasonForDate(date)],
    physical, spiritual, both: physical && spiritual,
  };
}

export function trainingTotals(records: DaybookRecords, through: string) {
  const physical = Object.keys(records.days).filter(date => date <= through && records.days[date]?.checks.movement);
  const spiritual = Object.keys(records.prayers ?? {}).filter(date => date <= through);
  return {
    physical: physical.length,
    spiritual: spiritual.length,
    both: physical.filter(date => records.prayers?.[date]).length,
  };
}
