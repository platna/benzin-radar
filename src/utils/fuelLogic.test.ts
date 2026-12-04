import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isBorOrOutskirts,
  isNagornayaWhitelist,
  isLeninskyDistrict,
  check95Fuel,
  isQueueStation,
  formatQueueTrafficLight,
  parseLimit,
  cleanDetailFuels,
  getStationFuelsInfo,
  parsePrice,
  getBrandInfo,
  getFreshnessText,
  mergeStationData
} from './fuelLogic.ts';

test('isBorOrOutskirts detects stop words and outskirt coordinates', () => {
  assert.equal(isBorOrOutskirts({ addr: 'г. Бор, ул. Ленина' }), true);
  assert.equal(isBorOrOutskirts({ addr: 'пос. Неклюдово, Шоссейная' }), true);
  assert.equal(isBorOrOutskirts({ addr: 'Нижний Новгород, ул. Родионова 163', lat: 56.31, lon: 44.02 }), false);
  assert.equal(isBorOrOutskirts({ addr: 'Лесной массив', lat: 56.36, lon: 44.05 }), true);
});

test('isNagornayaWhitelist matches exactly the 17 allowed stations', () => {
  // Lukoil / Teboil addresses
  assert.equal(isNagornayaWhitelist({ brand: 'Лукойл', addr: 'Слобода Печёры, 10' }), true);
  assert.equal(isNagornayaWhitelist({ brand: 'Лукойл', addr: 'ул. Родионова, 163' }), true);
  assert.equal(isNagornayaWhitelist({ brand: 'Teboil', addr: 'Казанское шоссе, 6' }), true);
  assert.equal(isNagornayaWhitelist({ brand: 'Лукойл', addr: 'Казанское шоссе, 16' }), false); // excluded
  assert.equal(isNagornayaWhitelist({ brand: 'Лукойл', addr: 'ул. Надежды Сусловой, 21' }), true);
  assert.equal(isNagornayaWhitelist({ brand: 'Лукойл', addr: 'ул. Ванеева, 110' }), true);
  assert.equal(isNagornayaWhitelist({ brand: 'Лукойл', addr: 'ул. Ванеева, 247' }), true);
  assert.equal(isNagornayaWhitelist({ brand: 'Лукойл', addr: 'пр. Гагарина, 23в' }), true);
  assert.equal(isNagornayaWhitelist({ brand: 'Лукойл', addr: 'пр. Гагарина, 31а' }), true);
  assert.equal(isNagornayaWhitelist({ brand: 'Лукойл', addr: 'ул. Магистральная, 6' }), true);

  // Gazpromneft addresses
  assert.equal(isNagornayaWhitelist({ brand: 'Газпромнефть', addr: 'ул. Тимирязева, 11' }), true);
  assert.equal(isNagornayaWhitelist({ brand: 'Газпромнефть', addr: 'пл. Юбилейная, 3' }), true);
  assert.equal(isNagornayaWhitelist({ brand: 'Газпромнефть', addr: 'пр. Академика Сахарова, 8' }), true);
  assert.equal(isNagornayaWhitelist({ brand: 'Газпромнефть', addr: 'ул. Магистральная, 10' }), true);
  assert.equal(isNagornayaWhitelist({ brand: 'Газпромнефть', addr: 'ул. Школьная, 70а' }), true);
  assert.equal(isNagornayaWhitelist({ brand: 'Газпромнефть', addr: 'ул. Школьная, 70б' }), true);
  assert.equal(isNagornayaWhitelist({ brand: 'Газпромнефть', addr: 'ул. Ларина, 32' }), true);
  assert.equal(isNagornayaWhitelist({ brand: 'Газпромнефть', addr: 'ул. Ларина, 2' }), true);

  // Non-matching
  assert.equal(isNagornayaWhitelist({ brand: 'Газпромнефть', addr: 'ул. Бекетова, 5' }), false);
  assert.equal(isNagornayaWhitelist({ brand: 'Нефтегаз', addr: 'ул. Родионова, 163' }), false);
});

test('isLeninskyDistrict matches correct streets and target brands', () => {
  assert.equal(isLeninskyDistrict({ brand: 'Газпромнефть', addr: 'пр. Ленина, 88' }), true);
  assert.equal(isLeninskyDistrict({ brand: 'Лукойл', addr: 'Комсомольское шоссе, 1б' }), true);
  assert.equal(isLeninskyDistrict({ brand: 'Лукойл', addr: 'ул. Новикова-Прибоя, 22' }), true);
  assert.equal(isLeninskyDistrict({ brand: 'Газпромнефть', addr: 'ул. Героя Попова, 35' }), true);
  assert.equal(isLeninskyDistrict({ brand: 'Teboil', addr: 'ул. Баумана, 48' }), true);
  assert.equal(isLeninskyDistrict({ brand: 'Татнефть', addr: 'пр. Ленина, 88' }), false); // Not target brand
});

test('check95Fuel correctly determines fuel availability and queue', () => {
  assert.deepEqual(check95Fuel({ status: 'no' }), { state: 'none', has95: false, has95Plus: false });
  assert.deepEqual(check95Fuel({ fuels_now: '92, ДТ' }), { state: 'none', has95: false, has95Plus: false });

  // When detail reports only diesel (even if fuels_now has 95), 95 is none
  const teboilOnlyDiesel = check95Fuel({ fuels_now: '92,95,95+,ДТ', detail: 'ДТ', status: 'yes' });
  assert.equal(teboilOnlyDiesel.state, 'none');
  assert.equal(teboilOnlyDiesel.has95, false);

  // When detail says 'видимо только дизель'
  const onlyDtComment = check95Fuel({ fuels_now: '92,95,95+,ДТ', detail: 'видимо только дизель', status: 'yes' });
  assert.equal(onlyDtComment.state, 'none');

  // 95 available
  const res1 = check95Fuel({ fuels_now: '92, 95, 100', status: 'available' });
  assert.equal(res1.state, 'available');
  assert.equal(res1.has95, true);

  // 95 with queue
  const res2 = check95Fuel({ fuels_now: '95', status: 'queue', detail: 'Очередь: 15-30 мин' });
  assert.equal(res2.state, 'queue');
  assert.equal(res2.has95, true);

  // 95+ / Экто / G-Drive in detail with minimal queue (до 15 мин is free/available, not queue)
  const res3 = check95Fuel({ detail: 'АИ-95 Экто в наличии. Очередь до 15 мин' });
  assert.equal(res3.has95Plus, true);
  assert.equal(res3.state, 'available');

  // 95+ available without queue
  const res4 = check95Fuel({ detail: 'АИ-95 Экто в наличии. Свободно' });
  assert.equal(res4.has95Plus, true);
  assert.equal(res4.state, 'available');

  // svc: only (automated payment terminal ping without driver confirmation)
  const res5 = check95Fuel({ status: 'yes', svc: 'only', confidence_base: 0.35 });
  assert.equal(res5.state, 'none');

  // Station without explicit 95 confirmation
  const popov58v = check95Fuel({
    brand: 'Газпромнефть',
    addr: 'ул Героя Попова, 58В',
    status: 'yes',
    svc: 'only',
    detail: '',
    fuels_now: ''
  });
  assert.equal(popov58v.state, 'none');
  assert.equal(popov58v.has95, false);
});

test('check95Fuel respects expired marks (>24h), negative phrases, and punctuation variants', () => {
  const staleTime = new Date(Date.now() - 25 * 3600 * 1000).toISOString();
  assert.deepEqual(
    check95Fuel({ status: 'yes', fuels_now: '92, 95', detail: '92, 95', last_driver_at: staleTime }),
    { state: 'none', has95: false, has95Plus: false }
  );

  for (const phrase of ['нет АИ-95', '95-го нет', '95 закончился', 'без АИ-95, только 92']) {
    const res = check95Fuel({ status: 'yes', fuels_now: '92, 95', detail: phrase });
    assert.equal(res.state, 'none', `Expected none for "${phrase}"`);
    assert.equal(res.has95, false);
  }

  for (const okText of ['92, 95.', 'АИ-95)', 'Есть 95-й и ДТ']) {
    const res = check95Fuel({ status: 'yes', detail: okText });
    assert.equal(res.state, 'available', `Expected available for "${okText}"`);
    assert.equal(res.has95, true);
  }
});

test('isQueueStation accurately identifies heavy queues and rejects green traffic lights', () => {
  assert.equal(isQueueStation({ detail: '92, 95, ДТ · Очередь до 15 мин' }), false);
  assert.equal(isQueueStation({ detail: '92, 95, ДТ · Очередь: нет' }), false);

  assert.equal(isQueueStation({ detail: '92, 95, ДТ · Очередь: 15-30 мин' }), true);
  assert.equal(isQueueStation({ detail: '92, 95, ДТ · Очередь: 30-60 мин' }), true);
  assert.equal(isQueueStation({ detail: '92, 95, ДТ · Очередь: 1-2 часа' }), true);

  assert.equal(isQueueStation({ status: 'no', detail: 'Очередь: 30 мин' }), false);
});

test('formatQueueTrafficLight returns green, yellow or red indicator', () => {
  const q1 = formatQueueTrafficLight('Очередь: до 15 мин');
  assert.equal(q1?.level, 'green');

  const q2 = formatQueueTrafficLight('Очередь: 15-30 мин');
  assert.equal(q2?.level, 'yellow');

  const q3 = formatQueueTrafficLight('Очередь: 1–2 часа');
  assert.equal(q3?.level, 'red');

  const q4 = formatQueueTrafficLight('Очередь: больше 2 часов');
  assert.equal(q4?.level, 'red');
});

test('parseLimit and parsePrice extract data accurately', () => {
  assert.equal(parseLimit('Лимит: 30 л в бак · Очередь до 15 мин'), '30 л в бак');
  assert.equal(parsePrice(undefined, 'Цена 59,20 ₽ за литр'), '59.20');
  assert.equal(parsePrice(61.5), '61.5');
});

test('cleanDetailFuels removes queue and limit duplicates', () => {
  assert.equal(cleanDetailFuels('92, 95, 95+, 100, ДТ · Лимит 30 л'), '92, 95, 95+, 100, ДТ');
  assert.equal(cleanDetailFuels('92, 95, 95+, 100, ДТ · Очередь до 15 мин'), '92, 95, 95+, 100, ДТ');
  assert.equal(cleanDetailFuels('92, 95, 95+, ДТ · Очередь 15-30 мин · Лимит 30 л в бак'), '92, 95, 95+, ДТ');
  assert.equal(cleanDetailFuels('Очередь до 15 мин'), null);
  assert.equal(cleanDetailFuels('Лимит 30 л'), null);
});

test('getBrandInfo classifies known brands', () => {
  assert.equal(getBrandInfo('Лукойл').displayName, 'Лукойл');
  assert.equal(getBrandInfo('Лукойл').premiumFuelName, '95 Экто');
  assert.equal(getBrandInfo('Газпромнефть').displayName, 'Газпромнефть');
  assert.equal(getBrandInfo('Газпромнефть').premiumFuelName, '95 G-Drive');
  assert.equal(getBrandInfo('Teboil').displayName, 'Teboil');
});

test('FALLBACK_STATIONS contains 17 Nagornaya and 11 Leninsky stations', async () => {
  const { FALLBACK_STATIONS } = await import('../data/mockStations.ts');
  const nagornaya = FALLBACK_STATIONS.filter(isNagornayaWhitelist);
  const leninsky = FALLBACK_STATIONS.filter(isLeninskyDistrict);
  assert.equal(nagornaya.length, 17, 'Nagornaya part should have exactly 17 stations');
  assert.equal(leninsky.length, 11, 'Leninsky district should have exactly 11 stations');
});

test('getStationFuelsInfo reads live detail, fuels_now, and safely avoids stale meta fallback', () => {
  const f1 = getStationFuelsInfo({ detail: '92, 95, ДТ · Лимит 30 л' });
  assert.equal(f1.text, '92, 95, ДТ');
  assert.equal(f1.source, 'live');
  assert.equal(f1.label, 'по последней отметке');

  const f2 = getStationFuelsInfo({ fuels_now: '92,95,95+,ДТ' });
  assert.equal(f2.text, '92, 95, 95+, ДТ');
  assert.equal(f2.label, 'актуально сегодня');

  const f3 = getStationFuelsInfo({ addr: 'ул Ванеева, 247', brand: 'Лукойл', meta: { f: ['dt', '92', '95', '100'] } });
  assert.equal(f3.text, 'нет свежих отметок');
  assert.equal(f3.source, 'last_known');
});

test('getFreshnessText handles ISO timestamps with timezone offsets correctly', () => {
  const fiveMinsAgo = new Date(Date.now() - 10 * 60 * 1000);
  // Format with explicit +03:00 offset
  const mskDate = new Date(fiveMinsAgo.getTime() + 3 * 3600 * 1000);
  const isoMsk = mskDate.toISOString().replace('Z', '+03:00');

  const res = getFreshnessText(isoMsk);
  assert.notEqual(res.timeMsk, '--:--');
  assert.equal(res.diffText, '10 мин. назад');
});

test('mergeStationData preserves svc, fuel_class, confirmations, meta, and null status', () => {
  const canon = {
    osm_id: '12345',
    brand: 'Лукойл',
    name: 'Лукойл',
    addr: 'ул. Тестовая, 1',
    lat: 56.3,
    lon: 44.0,
    status: null,
    fuels_now: ''
  };

  const mergedWithNullStatus = mergeStationData(canon, [
    {
      osm_id: '12345',
      lat: 56.3,
      lon: 44.0,
      status: null,
      svc: 'only',
      fuel_class: '5',
      confirmations: 4,
      meta: { f: ['dt', '92', '95'] }
    }
  ], 1.4);

  assert.equal(mergedWithNullStatus.status, null);
  assert.equal(mergedWithNullStatus.svc, 'only');
  assert.equal(mergedWithNullStatus.fuel_class, '5');
  assert.equal(mergedWithNullStatus.confirmations, 4);
  assert.deepEqual(mergedWithNullStatus.meta, { f: ['dt', '92', '95'] });
  assert.equal(mergedWithNullStatus.distance_km, 1.4);
});
