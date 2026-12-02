export type Coordinates = { lat: number; lng: number };

export function isValidCoordinates({ lat, lng }: Coordinates): boolean {
  return (
    Number.isFinite(lat) &&
    lat >= -90 &&
    lat <= 90 &&
    Number.isFinite(lng) &&
    lng >= -180 &&
    lng <= 180
  );
}
