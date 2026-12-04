import { useState, useEffect, useCallback, useRef } from 'react';
import { DistrictTab } from '../types/station';
import { DISTRICT_CENTERS, getDistanceKm, UserCoords } from '../utils/geo';

export interface GeoNotification {
  type: 'manual' | 'auto' | 'error';
  title: string;
  message: string;
  time: string;
}

interface UseGeolocationOptions {
  onDetectDistrict: (district: DistrictTab) => void;
  onNotify: (notification: GeoNotification) => void;
}

const GEO_STORAGE_KEY = 'benzin_geo_enabled';

export function useGeolocation({ onDetectDistrict, onNotify }: UseGeolocationOptions) {
  const [userCoords, setUserCoords] = useState<UserCoords | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const hasAutoSwitchedDistrictRef = useRef(false);

  const requestGeolocation = useCallback(
    (silent = false) => {
      if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
        if (!silent) {
          onNotify({
            type: 'error',
            title: 'Геолокация недоступна',
            message: 'Ваш браузер не поддерживает определение GPS-координат.',
            time: 'GPS',
          });
        }
        return;
      }

      setIsLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lon = pos.coords.longitude;
          setUserCoords({ lat, lon });
          setIsLocating(false);

          try {
            localStorage.setItem(GEO_STORAGE_KEY, 'true');
          } catch {
            // Ignore
          }

          if (!hasAutoSwitchedDistrictRef.current) {
            hasAutoSwitchedDistrictRef.current = true;
            const distToLeninsky = getDistanceKm(
              lat,
              lon,
              DISTRICT_CENTERS.leninsky.lat,
              DISTRICT_CENTERS.leninsky.lon
            );
            const distToNagornaya = getDistanceKm(
              lat,
              lon,
              DISTRICT_CENTERS.nagornaya.lat,
              DISTRICT_CENTERS.nagornaya.lon
            );
            onDetectDistrict(distToLeninsky < distToNagornaya ? 'leninsky' : 'nagornaya');
          }

          if (!silent) {
            onNotify({
              type: 'manual',
              title: 'Геопоиск включен',
              message: 'АЗС с бензином отсортированы от самой близкой к вам!',
              time: '📍 GPS',
            });
          }
        },
        () => {
          setIsLocating(false);
          try {
            localStorage.removeItem(GEO_STORAGE_KEY);
          } catch {
            // Ignore
          }
          if (!silent) {
            onNotify({
              type: 'error',
              title: 'Доступ к GPS отклонен',
              message: 'Разрешите доступ к геопозиции в настройках браузера.',
              time: 'GPS',
            });
          }
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    },
    [onDetectDistrict, onNotify]
  );

  const toggleGeolocation = useCallback(() => {
    if (userCoords) {
      setUserCoords(null);
      try {
        localStorage.removeItem(GEO_STORAGE_KEY);
      } catch {
        // Ignore
      }
      onNotify({
        type: 'auto',
        title: 'Геопоиск отключен',
        message: 'Возвращена стандартная сортировка списка.',
        time: 'GPS',
      });
    } else {
      requestGeolocation(false);
    }
  }, [userCoords, requestGeolocation, onNotify]);

  useEffect(() => {
    try {
      if (localStorage.getItem(GEO_STORAGE_KEY) === 'true') {
        requestGeolocation(true);
      }
    } catch {
      // Ignore
    }
  }, [requestGeolocation]);

  return {
    userCoords,
    isLocating,
    toggleGeolocation,
  };
}
