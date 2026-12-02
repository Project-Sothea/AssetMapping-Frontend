import { parseCoordinateSearch } from './parseCoordinateSearch';

test('converts pasted degrees, minutes and decimal seconds to decimal coordinates', () => {
  const result = parseCoordinateSearch(`13°09'32.1"N 103°21'31.9"E`);
  expect(result).toEqual({
    ok: true,
    coordinates: { lat: expect.closeTo(13.1589166667, 8), lng: expect.closeTo(103.3588611111, 8) },
  });
});

test('accepts typographic marks and lowercase south and west', () => {
  expect(parseCoordinateSearch(' 13° 9′ 36″ s,\u00a0103° 21’ 36” w ')).toEqual({
    ok: true,
    coordinates: { lat: -13.16, lng: -103.36 },
  });
});

test.each([
  ['13.158921, 103.358872', 13.158921, 103.358872],
  [' -0.123456789 +103.4 ', -0.123456789, 103.4],
  ['0,0', 0, 0],
  ['90, -180', 90, -180],
  ['-90,180', -90, 180],
])('parses %s in latitude-first order', (input, lat, lng) => {
  expect(parseCoordinateSearch(input)).toEqual({ ok: true, coordinates: { lat, lng } });
});

test.each([
  '',
  '13',
  '13, 103 trailing text',
  '13,,103',
  '103, 13',
  '13, 181',
  'NaN, 103',
  'https://maps.example.com/13,103',
  `13°60'0"N 103°0'0"E`,
  `13°0'60"N 103°0'0"E`,
  `90°0'1"N 103°0'0"E`,
  `13°0'0"E 103°0'0"N`,
  `-13°0'0"S 103°0'0"E`,
])('rejects invalid coordinates %j', (input) => {
  expect(parseCoordinateSearch(input)).toMatchObject({ ok: false, message: expect.any(String) });
});
