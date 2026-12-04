export interface UserCoords {
  lat: number;
  lon: number;
}

export const DISTRICT_CENTERS = {
  leninsky: { lat: 56.28, lon: 43.92 },
  nagornaya: { lat: 56.29, lon: 44.03 },
} as const;

// Формула Гаверсинуса для точного расчета расстояния в километрах
export function getDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}
