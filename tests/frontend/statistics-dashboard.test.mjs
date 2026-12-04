import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  buildStatisticsDashboard,
  countryName,
  parseMonth,
  rankingIds,
  rankingTableRows,
  shareText,
} from '../../frontend/themes/custom/app/statistics-page/statistics-page/statistics-dashboard.helpers.ts';

const ITEM_ID = 'd15ed831-8731-49ae-971d-2da8e201f1a1';
const PERSON_ID = '7ee0bd3a-9a09-4570-9a2b-123456789abc';
const COLLECTION_ID = '17ff7c31-d290-44fd-b002-dab09b4a9f45';
const OPTIONS = { locale: 'pt-BR', now: new Date(2026, 10, 18) };

const ready = (type, points) => ({ type, status: 'ready', report: { reportType: type, points } });
const failed = (type) => ({ type, status: 'error' });
const loading = (type) => ({ type, status: 'loading' });
const month = (label, views) => ({ id: label, label, type: 'date', values: { views } });

const itemReports = (overrides = {}) => {
  const base = {
    TotalVisits: ready('TotalVisits', [{ id: ITEM_ID, type: 'item', values: { views: 1284 } }]),
    TotalVisitsPerMonth: ready('TotalVisitsPerMonth', [month('September 2026', 203), month('October 2026', 188), month('November 2026', 74)]),
    TotalDownloads: ready('TotalDownloads', [
      { id: 'b', label: 'Apendice.pdf', type: 'bitstream', values: { views: 28 } },
      { id: 'a', label: 'TCC.pdf', type: 'bitstream', values: { views: 489 } },
    ]),
    TopCountries: ready('TopCountries', [
      { id: 'BR', label: 'Brazil', type: 'country', values: { views: 1198 } },
      { id: 'PT', label: 'Portugal', type: 'country', values: { views: 86 } },
    ]),
    TopCities: ready('TopCities', [{ id: 'Arapiraca', type: 'city', values: { views: 512 } }]),
  };
  return Object.values({ ...base, ...overrides });
};

test('item: downloads sum the listed files, largest first, numbers in pt-BR', () => {
  const data = buildStatisticsDashboard(itemReports(), 'item', ITEM_ID, OPTIONS);
  assert.equal(data.status, 'ready');
  assert.equal(data.visits.data.text, '1.284');
  assert.equal(data.downloads.data.totalText, '517');
  assert.deepEqual(data.downloads.data.files.map((file) => file.label), ['TCC.pdf', 'Apendice.pdf']);
  assert.equal(data.downloads.data.files[0].width, 100);
});

test('item: months mark the current and the best month and keep zeros', () => {
  const data = buildStatisticsDashboard(itemReports({
    TotalVisitsPerMonth: ready('TotalVisitsPerMonth', [month('September 2026', 0), month('October 2026', 188), month('November 2026', 74)]),
  }), 'item', ITEM_ID, OPTIONS);
  const bars = data.months.data.bars;
  assert.deepEqual(bars.map((bar) => bar.value), [0, 188, 74]);
  assert.deepEqual(bars.map((bar) => bar.current), [false, false, true]);
  assert.deepEqual(bars.map((bar) => bar.best), [false, true, false]);
  assert.equal(bars[1].longLabel, 'outubro de 2026');
  assert.equal(data.months.data.totalText, '262');
});

test('item: summary facts come only from loaded data', () => {
  const data = buildStatisticsDashboard(itemReports(), 'item', ITEM_ID, OPTIONS);
  assert.deepEqual(data.facts.map((fact) => fact.key), [
    'repository.statistics.fact.downloads-main',
    'repository.statistics.fact.best-month',
    'repository.statistics.fact.top-place',
  ]);
  assert.equal(data.facts[2].params.country, 'Brasil');
  assert.equal(data.facts[2].params.share, '93%');
});

test('item without downloads is partial, not empty', () => {
  const data = buildStatisticsDashboard(itemReports({ TotalDownloads: ready('TotalDownloads', []) }), 'item', ITEM_ID, OPTIONS);
  assert.equal(data.status, 'ready');
  assert.deepEqual(data.downloads.data.files, []);
  assert.equal(data.facts[0].key, 'repository.statistics.fact.no-downloads');
});

test('a failed report only fails its own block and names what to retry', () => {
  const data = buildStatisticsDashboard(itemReports({ TopCities: failed('TopCities') }), 'item', ITEM_ID, OPTIONS);
  assert.equal(data.status, 'ready');
  assert.equal(data.places.status, 'error');
  assert.deepEqual(data.places.types, ['TopCities']);
  assert.equal(data.places.data, null);
  assert.equal(data.downloads.status, 'ready');
  assert.ok(!data.facts.some((fact) => fact.key.includes('top-')));
});

test('dashboard waits while any report is loading', () => {
  const data = buildStatisticsDashboard(itemReports({ TopCountries: loading('TopCountries') }), 'item', ITEM_ID, OPTIONS);
  assert.equal(data.status, 'loading');
});

test('no usage at all is the empty state; a scoped zero is kept', () => {
  const data = buildStatisticsDashboard([
    ready('TotalVisits', [{ id: COLLECTION_ID, type: 'collection', values: { views: 0 } }]),
    ready('TotalVisitsPerMonth', [month('October 2026', 0), month('November 2026', 0)]),
    ready('TopCountries', []),
    ready('TopCities', []),
  ], 'collection', COLLECTION_ID, OPTIONS);
  assert.equal(data.status, 'empty');
  assert.equal(data.visits.data.value, 0);
});

test('collection total requires a point with its own type and UUID', () => {
  const data = buildStatisticsDashboard([
    ready('TotalVisits', [{ id: ITEM_ID, type: 'item', values: { views: 62 } }]),
    ready('TotalVisitsPerMonth', [month('November 2026', 5)]),
    ready('TopCountries', []),
    ready('TopCities', []),
  ], 'community', COLLECTION_ID, OPTIONS);
  assert.equal(data.visits.data, null);
  assert.equal(data.downloads.data, null);
});

test('countries beyond the first five are grouped with their share', () => {
  const codes = ['BR', 'PT', 'US', 'AO', 'MZ', 'CV', 'AR'];
  const data = buildStatisticsDashboard(itemReports({
    TopCountries: ready('TopCountries', codes.map((id, index) => ({ id, label: id, type: 'country', values: { views: 100 - index * 10 } }))),
  }), 'item', ITEM_ID, OPTIONS);
  const countries = data.places.data.countries;
  assert.equal(countries.length, 6);
  assert.equal(countries[5].id, '__others__');
  assert.equal(countries[5].label, '2');
  assert.equal(countries[5].value, 90);
  assert.equal(data.places.data.countriesAll.length, 7);
});

test('site ranks records with Discovery details and never builds a total', () => {
  const states = [ready('TotalVisits', [
    { id: PERSON_ID, label: 'Santos, Maria', type: 'item', values: { views: 4 } },
    { id: ITEM_ID, label: 'Trabalho', type: 'item', values: { views: 62 } },
  ])];
  const data = buildStatisticsDashboard(states, 'site', 'site-id', {
    ...OPTIONS,
    details: {
      [PERSON_ID]: { entityType: 'Person', context: [] },
      [ITEM_ID]: { context: ['TCC', 'Enfermagem', '2024'] },
    },
  });
  assert.equal(data.visits.data, null);
  assert.equal(data.ranking.data.top.label, 'Trabalho');
  assert.deepEqual(data.ranking.data.top.context, ['TCC', 'Enfermagem', '2024']);
  assert.equal(data.ranking.data.rest[0].person, true);
  assert.equal(data.ranking.data.rest[0].rank, 2);
  assert.deepEqual(rankingIds(states), [PERSON_ID, ITEM_ID]);
  assert.deepEqual(rankingTableRows(data.ranking.data).map((row) => row.extraKey), [
    'repository.statistics.tables.type.record',
    'repository.statistics.tables.type.person',
  ]);
});

test('formatting helpers: shares, month labels and country names', () => {
  assert.equal(shareText(1198, 1284, 'pt-BR'), '93%');
  assert.equal(shareText(11, 1284, 'pt-BR'), '0,9%');
  assert.equal(shareText(1, 0, 'pt-BR'), '');
  assert.deepEqual(parseMonth('May 2026'), { month: 4, year: 2026 });
  assert.equal(parseMonth('2026-05'), null);
  assert.equal(countryName({ id: 'US', label: 'United States' }, 'pt-BR'), 'Estados Unidos');
  assert.equal(countryName({ id: 'unknown', label: 'Somewhere' }, 'pt-BR'), 'Somewhere');
});
