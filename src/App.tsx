import { useState, useEffect, useMemo, useCallback } from 'react';
import { Station, DistrictTab, FuelStatusFilter } from './types/station';
import {
  isNagornayaWhitelist,
  isLeninskyDistrict,
  check95Fuel,
  isQueueStation,
  mergeStationData,
} from './utils/fuelLogic';
import { getDistanceKm } from './utils/geo';
import { TARGET_STATIONS_NN } from './data/mockStations';
import { useStations } from './hooks/useStations';
import { useGeolocation } from './hooks/useGeolocation';
import { usePullToRefresh, PULL_THRESHOLD } from './hooks/usePullToRefresh';
import { Header } from './components/Header';
import { Tabs } from './components/Tabs';
import { DeficitSummary } from './components/DeficitSummary';
import { StationCard } from './components/StationCard';
import { InfoModal } from './components/InfoModal';
import { Toast, ToastNotification } from './components/Toast';
import {
  ChangelogModal,
  CHANGELOG_VERSION,
  CHANGELOG_STORAGE_KEY,
} from './components/ChangelogModal';
import { AlertCircle, RefreshCw, Layers, Navigation } from 'lucide-react';

function computeDistrictStats(list: Station[]) {
  let available = 0;
  let free = 0;
  let queue = 0;

  list.forEach((s) => {
    const fuel = check95Fuel(s);
    if (fuel.state !== 'none') {
      available++;
      if (isQueueStation(s)) queue++;
      else free++;
    }
  });

  const total = list.length;
  return { total, available, free, queue, empty: Math.max(0, total - available) };
}

export default function App() {
  const [currentDistrict, setCurrentDistrict] = useState<DistrictTab>('nagornaya');
  const [activeFilter, setActiveFilter] = useState<FuelStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [toast, setToast] = useState<ToastNotification | null>(null);

  const [isChangelogOpen, setIsChangelogOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem(CHANGELOG_STORAGE_KEY) !== CHANGELOG_VERSION;
    } catch {
      return false;
    }
  });

  const handleCloseChangelog = useCallback(() => {
    setIsChangelogOpen(false);
    try {
      localStorage.setItem(CHANGELOG_STORAGE_KEY, CHANGELOG_VERSION);
    } catch {
      // Ignore
    }
  }, []);

  const showToast = useCallback(
    (notification: Omit<ToastNotification, 'id'>) => {
      setToast({ id: Date.now(), ...notification });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  const canonicalNagornaya = useMemo(() => TARGET_STATIONS_NN.filter(isNagornayaWhitelist), []);
  const canonicalLeninsky = useMemo(() => TARGET_STATIONS_NN.filter(isLeninskyDistrict), []);

  const { stations, isRefreshing, isLiveApi, lastUpdatedTime, loadStations } = useStations({
    nagornayaCount: canonicalNagornaya.length,
    leninskyCount: canonicalLeninsky.length,
    onNotify: showToast,
  });

  const { userCoords, isLocating, toggleGeolocation } = useGeolocation({
    onDetectDistrict: setCurrentDistrict,
    onNotify: showToast,
  });

  const { pullOffset, handleTouchStart, handleTouchMove, handleTouchEnd } = usePullToRefresh({
    isRefreshing,
    onRefresh: () => loadStations(true, true),
  });

  const mergeWithDistance = useCallback(
    (canon: Station): Station => {
      const distanceKm = userCoords
        ? getDistanceKm(userCoords.lat, userCoords.lon, canon.lat, canon.lon)
        : undefined;
      return mergeStationData(canon, stations, distanceKm);
    },
    [stations, userCoords]
  );

  const nagornayaAll = useMemo(
    () => canonicalNagornaya.map(mergeWithDistance),
    [canonicalNagornaya, mergeWithDistance]
  );
  const leninskyAll = useMemo(
    () => canonicalLeninsky.map(mergeWithDistance),
    [canonicalLeninsky, mergeWithDistance]
  );

  const nagornayaStats = useMemo(() => computeDistrictStats(nagornayaAll), [nagornayaAll]);
  const leninskyStats = useMemo(() => computeDistrictStats(leninskyAll), [leninskyAll]);

  const activeDistrictList = currentDistrict === 'nagornaya' ? nagornayaAll : leninskyAll;
  const currentStats = currentDistrict === 'nagornaya' ? nagornayaStats : leninskyStats;

  const displayedStations = useMemo(() => {
    return activeDistrictList
      .filter((s) => {
        const fuel = check95Fuel(s);
        const brand = (s.brand || s.name || '').toLowerCase();
        const addr = (s.addr || s.address || '').toLowerCase();

        if (activeFilter === 'available_only') {
          if (fuel.state === 'none') return false;
        } else if (activeFilter === 'no_queue') {
          if (fuel.state === 'none') return false;
          if (isQueueStation(s)) return false;
        } else if (activeFilter === 'lukoil') {
          if (!brand.includes('лукойл') && !brand.includes('lukoil')) return false;
        } else if (activeFilter === 'gpn') {
          if (!brand.includes('газпром') && !brand.includes('gazprom')) return false;
        } else if (activeFilter === 'teboil') {
          if (!brand.includes('teboil') && !brand.includes('тебойл')) return false;
        }

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchesAddr = addr.includes(q);
          const matchesBrand = brand.includes(q);
          const matchesName = (s.name || '').toLowerCase().includes(q);
          if (!matchesAddr && !matchesBrand && !matchesName) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const aFuel = check95Fuel(a);
        const bFuel = check95Fuel(b);
        const aScore = aFuel.state === 'none' ? 2 : isQueueStation(a) ? 1 : 0;
        const bScore = bFuel.state === 'none' ? 2 : isQueueStation(b) ? 1 : 0;

        if (aScore !== bScore) {
          return aScore - bScore;
        }

        if (typeof a.distance_km === 'number' && typeof b.distance_km === 'number') {
          return a.distance_km - b.distance_km;
        }

        return 0;
      });
  }, [activeDistrictList, activeFilter, searchQuery]);

  return (
    <div
      className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500/30 selection:text-emerald-200 relative"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Плашка индикатора жеста Pull-to-refresh */}
      <div
        className="fixed top-2 left-1/2 -translate-x-1/2 z-50 transition-all duration-200 pointer-events-none"
        style={{
          transform: `translate(-50%, ${pullOffset > 0 ? pullOffset - 15 : isRefreshing ? 55 : -70}px)`,
          opacity: pullOffset > 0 || isRefreshing ? 1 : 0,
        }}
      >
        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/95 border border-emerald-500/40 shadow-xl shadow-black/80 text-xs font-semibold text-emerald-300 backdrop-blur-md">
          <RefreshCw
            className={`w-3.5 h-3.5 ${
              isRefreshing
                ? 'animate-spin text-emerald-400'
                : pullOffset >= PULL_THRESHOLD
                ? 'text-emerald-400'
                : 'text-slate-400'
            }`}
            style={
              !isRefreshing
                ? { transform: `rotate(${Math.min(360, pullOffset * 4)}deg)` }
                : undefined
            }
          />
          <span>
            {isRefreshing
              ? 'Обновление данных...'
              : pullOffset >= PULL_THRESHOLD
              ? 'Отпустите для обновления'
              : 'Потяните для обновления'}
          </span>
        </div>
      </div>

      <Header
        lastUpdatedTime={lastUpdatedTime}
        isRefreshing={isRefreshing}
        onRefresh={() => loadStations(true, true)}
        isLiveApi={isLiveApi}
        onOpenInfo={() => setIsInfoOpen(true)}
      />

      <main className="flex-1 w-full max-w-md md:max-w-4xl lg:max-w-6xl xl:max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
        <Tabs
          currentDistrict={currentDistrict}
          onSelectDistrict={(tab) => {
            setCurrentDistrict(tab);
            setSearchQuery('');
          }}
          nagornayaAvailableCount={nagornayaStats.available}
          nagornayaTotalCount={nagornayaStats.total}
          leninskyAvailableCount={leninskyStats.available}
          leninskyTotalCount={leninskyStats.total}
          activeFilter={activeFilter}
          onSelectFilter={setActiveFilter}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        <DeficitSummary
          districtTitle={currentDistrict === 'nagornaya' ? 'Нагорная часть' : 'Ленинский район'}
          totalStations={currentStats.total}
          availableCount={currentStats.available}
          freeCount={currentStats.free}
          queueCount={currentStats.queue}
          emptyCount={currentStats.empty}
        />

        {/* Панель управления списком и Умная кнопка Геолокации */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs px-1 text-slate-400">
          <div className="flex items-center gap-1.5 font-semibold text-slate-300">
            <Layers className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              Список АЗС ({displayedStations.length}
              {displayedStations.length !== activeDistrictList.length && ` из ${activeDistrictList.length}`})
            </span>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {activeFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setActiveFilter('all')}
                className="text-[11px] text-emerald-400 hover:underline cursor-pointer mr-1"
              >
                Сбросить фильтр
              </button>
            )}

            <button
              type="button"
              onClick={toggleGeolocation}
              disabled={isLocating}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer active:scale-95 ${
                userCoords
                  ? 'bg-blue-600/20 text-blue-300 border-blue-500/40 shadow-sm shadow-blue-950/50'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
              }`}
              title={
                userCoords
                  ? 'Нажмите, чтобы отключить сортировку по GPS'
                  : 'Найти ближайшие ко мне АЗС с бензином'
              }
            >
              <Navigation
                className={`w-3.5 h-3.5 ${
                  userCoords
                    ? 'text-blue-400 fill-blue-400/20'
                    : isLocating
                    ? 'animate-spin text-sky-400'
                    : 'text-slate-400'
                }`}
              />
              <span>
                {isLocating
                  ? 'Поиск GPS...'
                  : userCoords
                  ? 'Рядом со мной · ВКЛ'
                  : 'Рядом со мной'}
              </span>
            </button>
          </div>
        </div>

        {/* Сетка АЗС */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-5 pb-10" data-testid="station-list">
          {displayedStations.length > 0 ? (
            displayedStations.map((station) => (
              <StationCard
                key={station.osm_id || `${station.lat}_${station.lon}`}
                station={station}
              />
            ))
          ) : (
            <div className="col-span-full bg-slate-900/60 border border-slate-800 rounded-2xl p-8 text-center space-y-3 my-4">
              <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">Ничего не найдено</h3>
              <p className="text-xs text-slate-400 max-w-xs mx-auto">
                По текущим параметрам фильтрации заправок не найдено.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveFilter('all');
                  setSearchQuery('');
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white border border-slate-700 cursor-pointer"
              >
                Показать все АЗС
              </button>
            </div>
          )}
        </div>
      </main>

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}

      <ChangelogModal isOpen={isChangelogOpen} onClose={handleCloseChangelog} />

      <InfoModal isOpen={isInfoOpen} onClose={() => setIsInfoOpen(false)} />

      <footer className="border-t border-slate-900 bg-slate-950 py-4 px-4 text-center text-[11px] text-slate-400 space-y-1.5">
        <p className="max-w-md mx-auto">
          Бензин Радар НН · Оперативный мониторинг наличия АИ-95, очередей и лимитов на АЗС Нижнего Новгорода
        </p>
        <div>
          <button
            type="button"
            onClick={() => setIsChangelogOpen(true)}
            className="text-emerald-400/90 hover:text-emerald-300 underline underline-offset-2 cursor-pointer text-[11px]"
          >
            Что нового в v{CHANGELOG_VERSION}
          </button>
        </div>
      </footer>
    </div>
  );
}
