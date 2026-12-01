import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptyDay, type Backup } from '../lib/daybook.ts';
import { lifetimeJourney } from '../lib/lifetime-journey.ts';
import { emptySeasonal, type SeasonalData } from '../lib/season-routines.ts';

test('lifetime history deduplicates actual practice days and orders seasons by latest activity', () => {
  const backup: Backup = { version: 1, days: {
    '2026-11-29': { ...emptyDay, checks: { offering:true, movement:true } },
    '2026-11-30': { ...emptyDay, note:'Thankful for family.' },
    '2026-12-01': { ...emptyDay, lifts:{ row:[{weight:'20',reps:'8'}] } },
    '2026-12-02': { ...emptyDay, note:' ', lifts:{ row:[{weight:'20',reps:''}] } },
  } };
  const seasonal: SeasonalData = { version:1, routines:[{
    id:'a', season:'Family prayer', title:'Pray', start:'2026-11-01',end:'2027-12-31',
    checked:['2026-11-29','2026-12-25','2027-03-12','2027-12-02'],
  }] };
  const actual = lifetimeJourney(backup, seasonal, '2027-03-12');
  assert.equal(actual.days, 5);
  assert.equal(actual.checkIns, 5);
  assert.deepEqual(actual.activityDates, ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-25', '2027-03-12']);
  assert.deepEqual(actual.seasons.map(s => [s.name,s.days,s.latest]), [
    ['Lent',1,'2027-03-12'],['Christmas',1,'2026-12-25'],['Advent',3,'2026-12-01'],
  ]);
  assert.deepEqual(actual.seasons[2].routines, ['Family prayer']);
});

test('empty days and undone check-ins leave no journey activity', () => {
  assert.deepEqual(lifetimeJourney({version:1,days:{'2026-11-29':emptyDay}}, emptySeasonal, '2026-12-25'),
    {days:0,activityDates:[],checkIns:0,seasons:[]});
});
