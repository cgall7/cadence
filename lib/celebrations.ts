import { christmasFeasts } from './liturgical-season.ts';
import type { Chapter } from './journey.ts';
import { saveRoutine, type SeasonalData } from './season-routines.ts';

export const celebrations = {
  christmas: {
    name: 'Christmas',
    invitation: 'Follow the star',
    prayer: 'Jesus, make my heart a home for you.',
    question: 'What gift will you bring?',
    scenes: [
      {
        art: 'nativity', alt: 'Mary and Joseph lean close to the newborn Jesus in the manger under the star of Bethlehem.',
        title: 'Jesus is born!', reference: 'Luke 2:6–20',
        body: 'There’s no room at the inn. Mary wraps her son in cloth and lays him in a manger. Out in the fields, the sky fills with angels singing glory to God.',
        next: 'Follow the star',
      },
      {
        art: 'magi', alt: 'Three kings ride across the hills toward the star over Bethlehem.',
        title: 'A light in the east', reference: 'Matthew 2:1–10',
        body: 'The Magi have come a long way to find the newborn king. When the star stops over the place where Jesus is, they’re overjoyed.',
        next: 'Open the treasures',
      },
      {
        art: 'gifts', alt: 'The Magi kneel and open their treasures before Jesus and Mary.',
        title: 'Gifts for the King', reference: 'Matthew 2:11–12',
        body: 'They kneel before the child and offer gold, frankincense and myrrh.',
        next: '',
      },
    ],
    gifts: [
      { name: 'Gold', title: 'Give away something you would have enjoyed keeping for yourself.' },
      { name: 'Incense', title: 'Pray by name for someone spending Christmas alone. Then call them.' },
      { name: 'Myrrh', title: 'Bring a meal or run an errand for someone who is hurting.' },
    ],
  },
  easter: {
    name: 'Easter',
    invitation: 'Enter the garden',
    prayer: 'Risen Jesus, help me recognize you at my table.',
    question: 'How will you share the joy?',
    scenes: [
      {
        art: 'garden-dawn', alt: 'Two women discover the empty tomb at sunrise. A folded cloth rests inside and the stone has been rolled away.',
        title: 'Christ is risen!', reference: 'Luke 24:1–9',
        body: 'At dawn the women bring spices to the tomb. The stone has been rolled away. Two men in dazzling clothes tell them that Jesus is alive.',
        next: 'Enter the garden',
      },
      {
        art: 'risen', alt: 'The risen Jesus greets Mary Magdalene among the lilies.',
        title: 'He calls her by name', reference: 'John 20:11–18',
        body: 'Through her tears, Mary mistakes Jesus for the gardener. Then he says her name. She turns and recognizes him. She runs to tell the disciples.',
        next: 'Walk to Emmaus',
      },
      {
        art: 'emmaus', alt: 'At supper in Emmaus, two disciples recognize Jesus as he breaks the bread.',
        title: 'Stay with us', reference: 'Luke 24:28–35',
        body: 'Two disciples invite a stranger in for supper. When he breaks the bread, they recognize Jesus.',
        next: '',
      },
    ],
    gifts: [
      { name: 'Invite', title: 'Invite someone who usually eats alone to share your next meal.' },
      { name: 'Tell', title: 'Tell a friend about a moment this week when hope surprised you.' },
      { name: 'Sing', title: 'Sing an Alleluia with someone or play your favorite Easter hymn for them.' },
    ],
  },
} as const;

export type Feast = keyof typeof celebrations;
export type Story = { feast: Feast; mode: 'demo' | 'live' };

export function feastFor(chapter: Chapter): Feast | null {
  return chapter.part === 'christmas' || chapter.part === 'easter' ? chapter.part : null;
}

export function feastDay(chapter: Chapter, date: string) {
  const index = chapter.days.indexOf(date);
  if (index < 0) return;
  if (chapter.part === 'christmas') {
    if (date.endsWith('-12-25')) return 'The Nativity of the Lord';
    if (date.endsWith('-01-01')) return 'Mary, Mother of God';
    const { epiphany, baptism } = christmasFeasts(Number(date.slice(0, 4)));
    if (Date.parse(date) === epiphany) return 'Epiphany';
    if (Date.parse(date) === baptism) return 'Baptism of the Lord';
  }
  if (chapter.part === 'easter') {
    if (index === 0) return 'Easter Sunday';
    if (index === 7) return 'Divine Mercy Sunday';
    if (index === 49) return 'Pentecost Sunday';
  }
}

// An explicit live choice uses the same one-day record as a personal practice.
// Replaying the story must never replace a completed choice or add a duplicate.
export function addGift(data: SeasonalData, chapter: Chapter, date: string, index: number) {
  const feast = feastFor(chapter);
  const gift = feast && celebrations[feast].gifts[index];
  if (!gift || !chapter.days.includes(date)) throw new Error('Choose a gift for this season.');
  if (data.routines.some(r => r.title === gift.title && r.start === date && r.end === date)) return data;
  return saveRoutine(data, crypto.randomUUID(), { season: chapter.title, title: gift.title, start: date, end: date });
}
