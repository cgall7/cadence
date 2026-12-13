import { christmasFeasts, easterSunday, liturgicalSeasonForDate } from './liturgical-season.ts';

// One small way to keep the feast on each civil day. December and January
// follow the U.S. calendar, where Epiphany and the Baptism move each year.
const december = [
  'Welcome Jesus with a Christmas carol or read Luke 2:6–14 aloud beside the manger.',
  'Remember St. Stephen by praying for someone who has made life difficult for you.',
  'Look through an old family photo. Tell someone the story behind it.',
  'Help a parent get a quiet moment today. Offer to take a chore off their hands.',
  'Make a cup of something warm for someone and stay to hear about their day.',
  'Call someone who gave you a gift. Tell them what you loved about it.',
  'Name three gifts of the past year at dinner. Thank God for each one.',
];

const january = [
  'Begin the year with a Hail Mary for the people you’ll meet this year.',
  'Set aside a portion of your next meal to bring to a neighbor.',
  'Share a favorite Christmas memory with the person who helped make it happen.',
  'Light a candle and pray for a family searching for a safe home.',
  'Read Matthew 2:1–12. What would you bring to the child in Bethlehem?',
  'Send a Christmas greeting to someone you missed in December.',
  'Ask someone older than you to teach you a Christmas song or tradition.',
  'Take a quiet walk. Look for a light in a window and pray for the people inside.',
  'Invite a friend to come with you to Mass this weekend.',
  'Keep the feast going. Play a carol while you make breakfast for someone.',
  'Tell someone about a gift you’ve noticed in them.',
  'Save a little time after dinner to share what brought you joy today.',
  'Write a thank-you note to someone who made your Christmas brighter.',
];

const easterDays = [
  // The Easter octave
  'Break bread together and ask each person to name one thing they’ve been waiting to celebrate.',
  'Take a sunrise walk or sit by a window. Thank Jesus for one new beginning.',
  'Tell someone the good news that Mary Magdalene brought to the disciples. Read John 20:18 together.',
  'Read Luke 24:28–35 at the table. Pass the bread and let everyone name a grace.',
  'Greet someone with the peace Jesus gave his friends. Make the first move toward reconciliation.',
  'Make breakfast for someone, as Jesus did by the sea. Read John 21:9–13.',
  'Bring flowers or a cheerful note to someone who can’t leave home.',
  'For Divine Mercy Sunday, pray “Jesus, I trust in you” for a person you find hard to forgive.',
  // Week two
  'Call someone who walked with you through a difficult season. Tell them what it meant.',
  'Plant a seed or tend a plant. Pray for a small beginning in someone else’s life.',
  'Take a friend outside for a few minutes. Ask what’s giving them hope.',
  'Put a favorite Easter hymn on while you do a chore for someone else.',
  'Choose a person who is grieving. Send a memory of the person they miss.',
  'Make a little more than you need for dinner and share the extra portion.',
  // Week three
  'After Mass, introduce yourself to someone whose face you recognize but whose name you don’t know.',
  'Tell a child or a friend the story of the empty tomb in your own words.',
  'Turn a lunch break into a small feast. Put the screens away and eat together.',
  'Write down a prayer that was answered differently than you expected.',
  'Spend ten minutes with someone who needs company. Let them choose what to talk about.',
  'Take a photo of new life outdoors and send it to someone who needs encouragement.',
  'Make plans to share Sunday breakfast with someone.',
  // Week four
  'Read John 10:11–15. Thank someone who has looked out for you like a good shepherd.',
  'Give someone a ride or help them get where they need to go.',
  'Put a note of encouragement where someone will find it tomorrow.',
  'Make a list of three people who taught you to pray. Pray for each of them today.',
  'Find a small way to celebrate someone else’s good news.',
  'Take a slow walk and pray for the people who live on your street.',
  'Set out your best dishes for an ordinary meal. Name one reason to celebrate.',
  // Week five
  'Invite someone to linger after a meal. Ask about a time they felt close to God.',
  'Read John 15:9–12. Choose one way to show a friend you love them.',
  'Take a task someone dreads and finish it for them quietly.',
  'Ask a neighbor what they need this week. Pick one thing you can do.',
  'Bring a snack and a few minutes of conversation to someone working a long day.',
  'Light a candle at dinner and pray for someone living far from home.',
  'Give an hour of the weekend to someone who could use a hand.',
  // Week six
  'Sing the Alleluia at Mass with your whole voice, or listen to it at home.',
  'Share a meal with someone whose story you’d like to know better.',
  'Name one way Lent made room for joy. Keep that space open today.',
  'Read Matthew 28:16–20. Think of one place you can bring Christ’s peace.',
  'Send a message to someone who helped you find your faith.',
  'Pray “Come, Holy Spirit” before a conversation you’ve been putting off.',
  'Give a little of your time to a parish or neighborhood project.',
  // Week seven and Pentecost
  'Gather for a meal and invite each person to name one gift they see in someone else.',
  'Ask the Holy Spirit for wisdom about a decision. Take a quiet minute to listen.',
  'Share a skill with someone who wants to learn it.',
  'Read Galatians 5:22–23 and choose one fruit of the Spirit to practice today.',
  'Reach out to someone who seems left out. Make a specific invitation.',
  'Thank someone who serves behind the scenes at your church or in your community.',
  'Look back over Easter. Tell someone which moment of joy you want to remember.',
  'Read Acts 2:1–11. Pray “Come, Holy Spirit” and share a meal with someone from a different tradition.',
];

export function feastAction(date: string) {
  const season = liturgicalSeasonForDate(date);
  const day = Number(date.slice(-2));
  if (season === 'christmas') {
    if (date.slice(5, 7) === '12') return december[day - 25];
    const { epiphany, baptism } = christmasFeasts(Number(date.slice(0, 4)));
    if (Date.parse(date) === epiphany) return 'For Epiphany, follow the Magi’s example. Give a gift in secret to someone who needs it.';
    if (Date.parse(date) === baptism) {
      return 'Remember your baptism. Make the Sign of the Cross and pray for your godparents.';
    }
    return january[day - 1];
  }
  if (season === 'easter') {
    return easterDays[(Date.parse(date) - easterSunday(Number(date.slice(0, 4)))) / 86_400_000];
  }
}
