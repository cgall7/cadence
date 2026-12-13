export type Entry = {id:string;date:string;type:'food'|'exercise'|'weight'|'water';name:string;meal?:'Breakfast'|'Lunch'|'Dinner'|'Snacks';calories?:number;protein?:number;carbs?:number;fat?:number;amount?:number;duration?:number;createdAt:string};
export type Profile = {name:string;calorieGoal:number;proteinGoal:number;carbGoal:number;fatGoal:number;waterGoal:number;activityGoal:number;weightGoal:number;unit:'lb'|'kg'};
export type HealthState = {schemaVersion:1;profile:Profile;entries:Entry[];habits:{id:string;title:string;dates:string[]}[]};
export const MIN_CALENDAR_DATE = '0001-01-01';
export const MAX_CALENDAR_DATE = '9999-12-31';
export function isCalendarDate(day: string): boolean {
 if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
 const date = new Date(day + 'T12:00:00Z');
 return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day;
}
export const dateKey=(date=new Date())=>`${String(date.getFullYear()).padStart(4,'0')}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
export const parseDay=(day:string)=>isCalendarDate(day)?new Date(day+'T12:00:00'):new Date(NaN);
/** Date navigation is calendar arithmetic, independent of DST and local offsets. */
export function shiftDay(day:string,delta:number):string {
 if (!isCalendarDate(day) || !Number.isSafeInteger(delta)) throw new RangeError('Use a valid calendar date and whole-day offset.');
 const timestamp = Date.parse(day + 'T12:00:00Z') + delta * 86_400_000;
 return new Date(Math.min(Date.parse(MAX_CALENDAR_DATE+'T12:00:00Z'),Math.max(Date.parse(MIN_CALENDAR_DATE+'T12:00:00Z'),timestamp))).toISOString().slice(0,10);
}
const KG_PER_LB = 0.45359237;
export const MAX_WEIGHT_KG = 2_000;
export const weightLimit = (unit: Profile['unit']) => unit === 'kg' ? MAX_WEIGHT_KG : MAX_WEIGHT_KG / KG_PER_LB;
/** Keep storage precision; round only when displaying or accepting a new input. */
export function convertWeight(value:number,from:Profile['unit'],to:Profile['unit']):number {
 return from === to ? value : from === 'lb' ? value * KG_PER_LB : value / KG_PER_LB;
}
export function compareEntriesChronologically(a:Entry,b:Entry):number {
 return a.date.localeCompare(b.date) || Date.parse(a.createdAt)-Date.parse(b.createdAt) || a.id.localeCompare(b.id);
}
export const defaults:Profile={name:'You',calorieGoal:2100,proteinGoal:130,carbGoal:250,fatGoal:70,waterGoal:2.5,activityGoal:45,weightGoal:155,unit:'lb'};
export function emptyState(profile=defaults):HealthState{return {schemaVersion:1,profile:{...profile},entries:[],habits:[{id:'h1',title:'Take a mindful moment',dates:[]},{id:'h2',title:'Get outside',dates:[]}]}}
export function demoState():HealthState{
 const today=dateKey();const entries:Entry[]=[];const add=(e:Omit<Entry,'id'|'createdAt'>)=>entries.push({...e,id:'demo-'+entries.length,createdAt:e.date+'T12:00:00.000Z'});
 for(let i=27;i>=0;i--){const date=shiftDay(today,-i);if(i>0){add({date,type:'food',name:'Daily meals',calories:1730+(i*83%430),protein:95+(i*7%40),carbs:180+(i*11%60),fat:50+(i*3%20),meal:'Lunch'});add({date,type:'exercise',name:i%2?'Morning walk':'Strength session',duration:30+(i*7%30),calories:180+(i*19%200)});add({date,type:'water',name:'Water',amount:1.75+(i%4)*.25})}if(i%3===0)add({date,type:'weight',name:'Weight check-in',amount:Math.round((164.2+i*.11+Math.sin(i)*.23)*10)/10})}
 add({date:today,type:'food',name:'Avocado toast & eggs',meal:'Breakfast',calories:420,protein:22,carbs:38,fat:20});
 add({date:today,type:'food',name:'Salmon nourish bowl',meal:'Lunch',calories:640,protein:42,carbs:68,fat:22});
 add({date:today,type:'food',name:'Greek yogurt & berries',meal:'Snacks',calories:245,protein:24,carbs:32,fat:5});
 add({date:today,type:'food',name:'Oat milk latte & banana',meal:'Snacks',calories:215,protein:10,carbs:37,fat:4});
 add({date:today,type:'exercise',name:'Morning walk',duration:35,calories:185});add({date:today,type:'exercise',name:'Full-body strength',duration:20,calories:140});
 add({date:today,type:'water',name:'Water',amount:1.5});
 return {schemaVersion:1,profile:{...defaults,name:'Colin'},entries,habits:[{id:'h1',title:'Take a mindful moment',dates:[today]},{id:'h2',title:'Get outside',dates:[today]}]};
}
export const foods=[
{name:'Avocado toast & eggs',calories:420,protein:22,carbs:38,fat:20,serving:'1 plate',image:'avocado-toast.jpg'},
{name:'Salmon nourish bowl',calories:640,protein:42,carbs:68,fat:22,serving:'1 bowl',image:'salmon-bowl.jpg'},
{name:'Greek yogurt & berries',calories:245,protein:24,carbs:32,fat:5,serving:'1 bowl',image:'yogurt-berries.jpg'},
{name:'Grilled chicken salad',calories:390,protein:38,carbs:20,fat:18,serving:'1 bowl',image:'chicken-salad.jpg'},
{name:'Banana',calories:105,protein:1,carbs:27,fat:0,serving:'1 medium',image:''},
{name:'Oat milk latte',calories:110,protein:3,carbs:16,fat:4,serving:'1 cup',image:''},
{name:'Apple',calories:95,protein:0,carbs:25,fat:0,serving:'1 medium',image:''},
{name:'Almonds',calories:164,protein:6,carbs:6,fat:14,serving:'28 g',image:''},
{name:'Oatmeal',calories:150,protein:5,carbs:27,fat:3,serving:'1 cup cooked',image:''},
{name:'Brown rice',calories:216,protein:5,carbs:45,fat:2,serving:'1 cup cooked',image:''},
{name:'Chicken breast',calories:165,protein:31,carbs:0,fat:4,serving:'100 g cooked',image:''},
{name:'Whole-wheat bread',calories:80,protein:4,carbs:14,fat:1,serving:'1 slice',image:''}
];
function sum(entries:readonly Entry[],key:'calories'|'protein'|'carbs'|'fat'|'duration'|'amount'):number {
 // Compensated summation prevents long journals accumulating rounding error.
 // Strip the final binary-decimal noise so 10 × 0.1 g reaches a 1 g goal.
 let total = 0, correction = 0;
 for (const entry of entries) {
  const value = (entry[key] ?? 0) - correction;
  const next = total + value;
  correction = (next-total)-value;
  total = next;
 }
 return Number(total.toPrecision(15));
}

const noEntries: readonly Entry[] = [];

export function indexJournalEntries(entries: readonly Entry[]) {
 const byDate = new Map<string, Entry[]>();
 const weights: Entry[] = [];
 for (const entry of entries) {
  const day = byDate.get(entry.date);
  if (day) day.push(entry);
  else byDate.set(entry.date, [entry]);
  if (entry.type === 'weight') weights.push(entry);
 }
 weights.sort(compareEntriesChronologically);
 return { entriesOn: (date: string): readonly Entry[] => byDate.get(date) ?? noEntries, weights };
}

export function totalsForDay(day: readonly Entry[]) {
 const food = day.filter(entry => entry.type === 'food');
 const exercise = day.filter(entry => entry.type === 'exercise');
 return {
  food, exercise,
  calories: sum(food, 'calories'),
  protein: sum(food, 'protein'),
  carbs: sum(food, 'carbs'),
  fat: sum(food, 'fat'),
  burned: sum(exercise, 'calories'),
  minutes: sum(exercise, 'duration'),
  water: sum(day.filter(entry => entry.type === 'water'), 'amount'),
 };
}

export function totals(entries: readonly Entry[], date: string) {
 return totalsForDay(entries.filter(entry => entry.date === date));
}
