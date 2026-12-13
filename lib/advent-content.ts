export const actions: Record<string, string> = {
  "2026-11-29": "Light the first candle. Tell the boys who you’re getting ready to welcome at Christmas.",
  "2026-11-30": "Pick one person to pray for throughout Advent. Offer your first skipped coffee for them.",
  "2026-12-01": "Pray one decade of the Rosary for your wife and boys.",
  "2026-12-02": "Take over one chore your wife usually carries and finish it without being asked.",
  "2026-12-03": "Pick a Confession time and put it on your calendar.",
  "2026-12-04": "Pray for someone who gets under your skin. Ask God to give them something good.",
  "2026-12-05": "Let the boys help pick food or a gift to give away. Tell them who it’s for.",
  "2026-12-06": "At Mass, offer a specific intention for each of your kids.",
  "2026-12-07": "Call someone who might be lonely and give them your full attention.",
  "2026-12-08": "Go to Mass for the Immaculate Conception. Ask Mary to help you grow in one virtue you need at home.",
  "2026-12-09": "Give your wife 15 minutes of undivided attention. Ask how she’s really doing and listen.",
  "2026-12-10": "Take 10 minutes of silence before the Blessed Sacrament, or pray quietly at home.",
  "2026-12-11": "Make a short examination of conscience before Confession. Pick one pattern you want God’s help changing.",
  "2026-12-12": "Go to Confession today if your parish schedule works, or keep the time you booked.",
  "2026-12-13": "Light the rose candle for Gaudete Sunday. Let each person name one thing that brought them joy.",
  "2026-12-14": "Thank someone for something specific they did for you this year.",
  "2026-12-15": "Pray a decade of the Rosary for someone who has lost a loved one.",
  "2026-12-16": "Give the money you’ve set aside from skipping coffee and treats.",
  "2026-12-17": "Pray the first O Antiphon, O Wisdom, and bring one decision to God.",
  "2026-12-18": "Make one repair you’ve been putting off. Apologize, return something, or follow through on a promise.",
  "2026-12-19": "Do one act of service with the boys. Let them do a real part of it.",
  "2026-12-20": "Read Luke 1:26–38 together. Ask the boys what they think Mary felt when the angel came.",
  "2026-12-21": "Take a quiet walk and thank God for three things you normally rush past.",
  "2026-12-22": "Pray by name for someone spending Christmas alone. Reach out if you can.",
  "2026-12-23": "Ask your wife what would take the most pressure off tomorrow. Handle that thing from start to finish.",
  "2026-12-24": "Read Luke 2:1–20 with the boys and let them put baby Jesus in the manger. Thank God for one way you grew this Advent."
};

export const commitments = [
  {
    "id": "offering",
    "category": "Spiritual",
    "title": "Morning offering and Gospel",
    "detail": "Give God the first 10 minutes of the day. Make a morning offering, read the daily Mass Gospel, and sit in silence with one line from it. If you miss the morning, pray at lunch."
  },
  {
    "id": "hallow",
    "category": "Spiritual",
    "title": "Hallow Advent Pray25 · It’s a Wonderful Life",
    "detail": "Listen in Hallow, then check off your session here."
  },
  {
    "id": "examen",
    "category": "Spiritual",
    "title": "Evening examen",
    "detail": "Take two minutes. Where did I receive grace? Where did I fail to love? What can I do differently tomorrow?"
  },
  {
    "id": "action",
    "category": "Spiritual",
    "title": "Daily Advent action",
    "detail": "Keep the Advent commitment for this date."
  },
  {
    "id": "coffee",
    "category": "Physical",
    "title": "No coffee",
    "detail": "Skip coffee for the day."
  },
  {
    "id": "snacks",
    "category": "Physical",
    "title": "No snacks",
    "detail": "Eat three satisfying meals. Include a source of protein at each meal and plan Monday dinner around pickup basketball."
  },
  {
    "id": "seconds",
    "category": "Physical",
    "title": "No seconds",
    "detail": "Put enough on the first plate, especially on lifting and basketball days."
  },
  {
    "id": "desserts",
    "category": "Physical",
    "title": "No desserts",
    "detail": "Keep this through Christmas Eve. Enjoy dessert on Christmas."
  },
  {
    "id": "movement",
    "category": "Physical",
    "title": "Follow today’s movement plan",
    "detail": "Use the weekly schedule below. On Sunday show rest and keep the family walk optional."
  },
  {
    "id": "morning-screen",
    "category": "Mental",
    "title": "No scrolling in the first 30 minutes",
    "detail": "Protect the first half hour after waking."
  },
  {
    "id": "evening-screen",
    "category": "Mental",
    "title": "No scrolling in the last 30 minutes",
    "detail": "Protect the last half hour before bed."
  },
  {
    "id": "reading",
    "category": "Mental",
    "title": "Read 10 pages",
    "detail": "Read 10 pages of a book chosen for Advent."
  },
  {
    "id": "phone",
    "category": "Family",
    "title": "Phone away at dinner and bedtime",
    "detail": "Put the phone out of reach during dinner and the boys’ bedtime."
  },
  {
    "id": "wreath",
    "category": "Family",
    "title": "Advent wreath and family prayer",
    "detail": "Light the Advent wreath at dinner or bedtime. Let one of the boys pick an intention and say one Our Father together. This can happen when they open their Advent chocolates."
  }
];

type MovementChallenge = {
  title: string;
  kind: 'rest' | 'game' | 'strength' | 'outdoors' | 'incline';
  detail: string;
  exercises: string[];
  // Both suggestions are optional ways to approach this one activity.
  guide: { art: string; alt: string; option: string; intention: string };
};

export const training: MovementChallenge[] = [
  {
    title: 'Rest day',
    kind: 'rest',
    guide: {
      art: 'training-sabbath',
      alt: 'A bench looks out over a lake toward a chapel in the mountains.',
      option: 'Let yourself rest. If a walk sounds good, invite someone along. Sitting together outside counts, too.',
      intention: 'Take a quiet moment to pray for someone who rarely gets a day off.',
    },
    detail: 'Take the day to rest. A gentle walk with your family is optional.',
    exercises: [],
  },
  {
    title: 'Pickup basketball',
    kind: 'game',
    guide: {
      art: 'training-pickup',
      alt: 'An orange basketball rests on a lakeside court at sunset.',
      option: 'No game today? Shoot around, play catch or take a movement break that works for you.',
      intention: 'Before you play, think of someone who tends to be picked last. Find a way to include them.',
    },
    detail: 'Meet up for a game. If plans change, get outside and move for a while.',
    exercises: [],
  },
  {
    title: 'Lift weights',
    kind: 'strength',
    guide: {
      art: 'training-strength',
      alt: 'Sunlight falls across a pair of dumbbells beside a mountain window.',
      option: 'Use the equipment you have, try a familiar bodyweight movement or choose a gentle seated alternative.',
      intention: 'As you pause between movements, pray for someone who could use a little strength today.',
    },
    detail: 'Choose a few upper-body movements you enjoy and work at your own pace.',
    exercises: ['Bench press', 'row', 'lat pulldown'],
  },
  {
    title: 'Lower-body strength',
    kind: 'strength',
    guide: {
      art: 'training-steps',
      alt: 'Sunlit steps lead through flowers to a blue-domed church above the sea.',
      option: 'If it feels good, take the stairs on an ordinary errand. A few gentle seated leg movements count, too.',
      intention: 'Think of someone taking a hard first step. Send them a word of encouragement today.',
    },
    detail: 'Give your legs some attention with weights or bodyweight movements.',
    exercises: ['Squat', 'Romanian deadlift', 'calf raises'],
  },
  {
    title: 'Walk or run outside',
    kind: 'outdoors',
    guide: {
      art: 'training-trail',
      alt: 'A footbridge crosses a stream on a sunlit forest trail.',
      option: 'Find a route you enjoy. Walk, roll or run at your own pace. An indoor route works just as well.',
      intention: 'Let the first beautiful thing you notice be the beginning of a prayer of thanks.',
    },
    detail: 'Take an easy route outdoors. Walk, jog, or mix the two as you feel like it.',
    exercises: [],
  },
  {
    title: 'Lift weights',
    kind: 'strength',
    guide: {
      art: 'training-iron',
      alt: 'Two kettlebells sit by an arched window overlooking a riverside town at sunset.',
      option: 'Choose one familiar movement. Try it without weights or take a shorter session if that suits you today.',
      intention: 'Pause between movements to thank God for someone who helped carry you through this week.',
    },
    detail: 'Spend a little time with the weights. Pick the movements that feel right today.',
    exercises: ['Overhead press', 'incline dumbbell press', 'row'],
  },
  {
    title: 'Incline walk',
    kind: 'incline',
    guide: {
      art: 'training-summit',
      alt: 'A winding path climbs above the clouds to a cross on a summit.',
      option: 'Choose a slope that feels comfortable. A level route or gentle seated movement is welcome, too.',
      intention: 'Bring to mind someone facing a hard climb of their own. Offer this time for them.',
    },
    detail: 'Find a hill or set a comfortable incline on a treadmill and settle into your walk.',
    // This day previously accepted sets. Keep the names for validating existing backups.
    exercises: ['Leg press', 'split squat', 'hamstring curl'],
  },
];

export const foodReminder = "Set aside what you’d have spent on coffee or treats. Use it for a grocery gift card or give it to your parish pantry.";

// The original 2026 family program stays available verbatim. The daily
// invitation on its own can be kept by a person in any household.
export const dailyAdventActions: Record<string, string> = {
  ...actions,
  '2026-11-29': 'Light the first Advent candle. Tell Jesus what you hope for as you wait for Christmas.',
  '2026-11-30': 'Choose one person to pray for throughout Advent. Start with an Our Father today.',
  '2026-12-01': 'Pray one decade of the Rosary for someone you love.',
  '2026-12-02': 'Take over a chore someone else usually carries. Finish it without being asked.',
  '2026-12-05': 'Choose food or a gift to give away. Pray for the person who will receive it.',
  '2026-12-06': 'Bring a friend’s intention to Mass today.',
  '2026-12-09': 'Give someone 15 minutes of undivided attention. Ask how they’re doing and listen.',
  '2026-12-13': 'On Gaudete Sunday, name one thing that brought you joy. Share it with someone.',
  '2026-12-16': 'Set aside the cost of a favorite treat for a food pantry or parish collection.',
  '2026-12-19': 'Invite a friend to join you in one small act of service today.',
  '2026-12-20': 'Read Luke 1:26–38. Imagine Mary’s surprise when the angel calls her by name.',
  '2026-12-23': 'Ask someone what would take the most pressure off tomorrow. Help with one thing.',
  '2026-12-24': 'Read Luke 2:1–20. Welcome Jesus into your home and thank God for one grace of Advent.',
};
