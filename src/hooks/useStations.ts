import { useState, useEffect, useCallback, useRef } from 'react';
import { Station } from '../types/station';
import { GOOGLE_SCRIPT_API_URL } from '../utils/fuelLogic';
import { TARGET_STATIONS_NN } from '../data/mockStations';

export interface StationsLoadNotification {
  type: 'manual' | 'auto' | 'error';
  title: string;
  message: string;
  time: string;
}

interface UseStationsOptions {
  nagornayaCount: number;
  leninskyCount: number;
  onNotify: (notification: StationsLoadNotification) => void;
}

function getNowMsk(): string {
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      timeZone: 'Europe/Moscow',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  }
}

export function useStations({ nagornayaCount, leninskyCount, onNotify }: UseStationsOptions) {
  const [stations, setStations] = useState<Station[]>(() => {
    try {
      const cached = localStorage.getItem('cached_live_stations');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return TARGET_STATIONS_NN;
  });

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLiveApi, setIsLiveApi] = useState(false);
  const [lastUpdatedTime, setLastUpdatedTime] = useState<string>(() => {
    try {
      return localStorage.getItem('cached_live_time') || 'только что';
    } catch {
      return 'только что';
    }
  });

  const lastFetchTimeRef = useRef<number>(0);

  const loadStations = useCallback(
    async (showIndicator = true, isManual = false) => {
      if (showIndicator) setIsRefreshing(true);
      let fetched = false;
      const currentMsk = getNowMsk();

      try {
        const sep = GOOGLE_SCRIPT_API_URL.includes('?') ? '&' : '?';
        const res = await fetch(`${GOOGLE_SCRIPT_API_URL}${sep}_t=${Date.now()}`, {
          signal: AbortSignal.timeout(30000),
        });
        if (res.ok) {
          const json = await res.json();
          const list = Array.isArray(json) ? json : json.stations;
          if (Array.isArray(list) && list.length > 0) {
            setStations(list);
            setIsLiveApi(true);
            setLastUpdatedTime(`МСК ${currentMsk}`);
            fetched = true;
            lastFetchTimeRef.current = Date.now();
            try {
              localStorage.setItem('cached_live_stations', JSON.stringify(list));
              localStorage.setItem('cached_live_time', `МСК ${currentMsk}`);
            } catch {
              // Ignore storage quota errors
            }
          }
        }
      } catch (e) {
        console.warn('Сбой загрузки данных:', e);
      }

      onNotify({
        type: fetched ? (isManual ? 'manual' : 'auto') : 'error',
        title: fetched ? 'Данные успешно обновлены' : 'Ошибка обновления',
        message: fetched
          ? `Синхронизированы оба района: ${nagornayaCount} Нагорная + ${leninskyCount} Ленинский`
          : 'Не удалось связаться с сервером. Показаны последние сохраненные данные.',
        time: `МСК ${currentMsk}`,
      });

      if (showIndicator) {
        setTimeout(() => setIsRefreshing(false), 400);
      }
    },
    [nagornayaCount, leninskyCount, onNotify]
  );

  useEffect(() => {
    loadStations(false, true);

    const interval = setInterval(() => {
      loadStations(false, false);
    }, 5 * 60 * 1000);

    const handleResume = () => {
      if (document.visibilityState === 'visible') {
        const secondsSinceLast = (Date.now() - lastFetchTimeRef.current) / 1000;
        if (secondsSinceLast > 60) {
          loadStations(true, true);
        }
      }
    };

    document.addEventListener('visibilitychange', handleResume);
    window.addEventListener('focus', handleResume);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleResume);
      window.removeEventListener('focus', handleResume);
    };
  }, [loadStations]);

  return {
    stations,
    isRefreshing,
    isLiveApi,
    lastUpdatedTime,
    loadStations,
  };
}
