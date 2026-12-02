import { isValidCoordinates, type Coordinates } from '~/shared/utils/coordinates';

type SearchResult = { ok: true; coordinates: Coordinates } | { ok: false; message: string };

const decimal = String.raw`([+-]?(?:\d+(?:\.\d+)?|\.\d+))`;
const separator = String.raw`(?:\s*,\s*|\s+)`;
const decimalPair = new RegExp(`^${decimal}${separator}${decimal}$`);
const dms = String.raw`(\d{1,3})\s*°\s*(\d{1,2})\s*'\s*(\d{1,2}(?:\.\d+)?)\s*"\s*`;
const dmsPair = new RegExp(`^${dms}([NS])${separator}${dms}([EW])$`, 'i');

function dmsToDecimal(degrees: string, minutes: string, seconds: string, hemisphere: string) {
  const limit = /[NS]/i.test(hemisphere) ? 90 : 180;
  const [d, m, s] = [Number(degrees), Number(minutes), Number(seconds)];
  if (d > limit || m >= 60 || s >= 60 || (d === limit && (m > 0 || s > 0))) return NaN;
  const value = d + m / 60 + s / 3600;
  return /[SW]/i.test(hemisphere) && value !== 0 ? -value : value;
}

export function parseCoordinateSearch(input: string): SearchResult {
  const normalized = input.trim().replace(/[′‘’]/g, "'").replace(/[″“”]/g, '"').replace(/−/g, '-');
  const digits = decimalPair.exec(normalized);
  const marked = dmsPair.exec(normalized);
  let coordinates: Coordinates;
  if (digits) {
    coordinates = { lat: Number(digits[1]), lng: Number(digits[2]) };
  } else if (marked) {
    coordinates = {
      lat: dmsToDecimal(marked[1], marked[2], marked[3], marked[4]),
      lng: dmsToDecimal(marked[5], marked[6], marked[7], marked[8]),
    };
    if (Number.isNaN(coordinates.lat) || Number.isNaN(coordinates.lng)) {
      return { ok: false, message: 'Check the degrees. Minutes and seconds must be below 60.' };
    }
  } else {
    return { ok: false, message: 'Enter latitude, then longitude, for example 12.83, 103.39.' };
  }

  return isValidCoordinates(coordinates)
    ? { ok: true, coordinates }
    : { ok: false, message: 'Latitude must be −90 to 90 and longitude −180 to 180.' };
}
