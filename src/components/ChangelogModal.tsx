import React, { useEffect } from 'react';
import { Sparkles, X } from 'lucide-react';

export const CHANGELOG_VERSION = '2.2';
export const CHANGELOG_STORAGE_KEY = 'benzin_seen_changelog_version';

interface ChangelogModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ChangelogModal: React.FC<ChangelogModalProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm modal-backdrop-enter"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-slate-900 border border-emerald-500/30 rounded-2xl shadow-2xl text-slate-200 overflow-hidden modal-panel-enter">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-800 bg-slate-900/95">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white">Важное обновление</h2>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  v{CHANGELOG_VERSION}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Новый адрес сайта и поиск АЗС по GPS</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="w-8 h-8 rounded-lg bg-slate-800/80 hover:bg-slate-700 flex items-center justify-center text-slate-400 hover:text-white transition-all border border-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5 text-xs leading-relaxed">
          {/* Блок 1: Переезд на новый домен */}
          <div className="p-3.5 rounded-xl bg-slate-950/90 border border-emerald-500/30 space-y-1.5">
            <div className="font-bold text-emerald-400 flex items-center gap-1.5 text-xs sm:text-sm">
              <span>🚀</span>
              <span>Переезд на новый адрес (работает без ВПН!)</span>
            </div>
            <p className="text-slate-300 text-[11px] leading-snug">
              Из-за блокировок провайдерами старого хостинга наш радар переехал на новый постоянный адрес:
            </p>
            <div className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 font-mono text-[11px] text-emerald-300 select-all break-all">
              https://platna.github.io/benzin-radar/
            </div>
            <p className="text-slate-400 text-[11px] leading-snug">
              Новая ссылка открывается мгновенно на любом интернете без ВПН. Сохраните её в закладки или добавьте на главный экран телефона!
            </p>
          </div>

          {/* Блок 2: Поиск по местоположению */}
          <div className="p-3.5 rounded-xl bg-slate-950/90 border border-blue-500/30 space-y-1.5">
            <div className="font-bold text-blue-400 flex items-center gap-1.5 text-xs sm:text-sm">
              <span>📍</span>
              <span>Поиск заправок по вашему местоположению</span>
            </div>
            <p className="text-slate-300 text-[11px] leading-snug">
              Нажмите кнопку <b>«Рядом со мной»</b> над списком станций — приложение запомнит выбор и будет автоматически:
            </p>
            <ul className="space-y-1 text-slate-300 text-[11px] pl-1">
              <li>• Само выбирать ваш район (Нагорная часть или Ленинский).</li>
              <li>• Показывать точное расстояние в километрах до каждой АЗС.</li>
              <li>• Поднимать на самый верх ближайшие к вам заправки, где прямо сейчас есть <b>АИ-95 без очередей</b>!</li>
            </ul>
          </div>
        </div>

        <div className="px-4 py-3 border-t border-slate-800 bg-slate-900/95">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 active:scale-[0.98] text-white font-bold text-xs shadow-lg shadow-emerald-950/60 transition-all cursor-pointer"
          >
            Отлично, понятно! 🚀
          </button>
        </div>
      </div>
    </div>
  );
};
