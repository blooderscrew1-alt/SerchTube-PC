import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, LayoutGrid, Search, Sparkles, X } from 'lucide-react';
import { ORB_STYLES_INFO, OrbStyle, SystemStatus, Track } from '../types';
import { OrbRenderer } from './OrbRenderers';

interface OrbGalleryModalProps {
  isOpen: boolean;
  currentStyle: OrbStyle;
  previewTrack?: Track | null;
  systemStatus?: SystemStatus;
  isPlaying?: boolean;
  volume?: number;
  onSelect: (style: OrbStyle) => void;
  onClose: () => void;
}

const CATEGORY_OPTIONS: string[] = [
  'Todos',
  ...Array.from(new Set(ORB_STYLES_INFO.map((orb) => orb.category)))
];

const normalizeForSearch = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

/**
 * La vista previa usa la misma paleta que el orbe real para que el usuario
 * reconozca el aspecto que tendrá con el estado actual del asistente.
 */
function getPreviewColors(status: SystemStatus, isPlaying: boolean) {
  switch (status) {
    case 'listening':
      return { primary: '#ef4444', secondary: '#dc2626', accent: '#f87171', glow: 'rgba(220, 38, 38, 0.75)' };
    case 'processing':
      return { primary: '#3b82f6', secondary: '#60a5fa', accent: '#93c5fd', glow: 'rgba(59, 130, 246, 0.7)' };
    case 'speaking':
      return { primary: '#ef4444', secondary: '#f97316', accent: '#fca5a5', glow: 'rgba(239, 68, 68, 0.7)' };
    case 'satellite_active':
      return { primary: '#22c55e', secondary: '#10b981', accent: '#86efac', glow: 'rgba(34, 197, 94, 0.7)' };
    case 'error':
      return { primary: '#dc2626', secondary: '#b91c1c', accent: '#f87171', glow: 'rgba(239, 68, 68, 0.65)' };
    case 'idle':
    default:
      return {
        primary: isPlaying ? '#ef4444' : '#06b6d4',
        secondary: '#3b82f6',
        accent: isPlaying ? '#f59e0b' : '#a855f7',
        glow: isPlaying ? 'rgba(220, 38, 38, 0.45)' : 'rgba(255, 255, 255, 0.1)'
      };
  }
}

export const OrbGalleryModal: React.FC<OrbGalleryModalProps> = ({
  isOpen,
  currentStyle,
  previewTrack,
  systemStatus = 'idle' as SystemStatus,
  isPlaying = false,
  volume = 5,
  onSelect,
  onClose
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Todos');
  const [previewStyle, setPreviewStyle] = useState<OrbStyle>(currentStyle);
  const [animatedThumbStyle, setAnimatedThumbStyle] = useState<OrbStyle | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const dialogRef = useRef<HTMLElement | null>(null);

  const colors = useMemo(
    () => getPreviewColors(systemStatus, isPlaying),
    [systemStatus, isPlaying]
  );

  const filteredStyles = useMemo(() => {
    const normalizedQuery = normalizeForSearch(query);
    return ORB_STYLES_INFO.filter((orb) => {
      if (category !== 'Todos' && orb.category !== category) return false;
      if (!normalizedQuery) return true;
      return normalizeForSearch(`${orb.name} ${orb.category} ${orb.description} ${orb.badge}`).includes(normalizedQuery);
    });
  }, [category, query]);

  const previewOrb = ORB_STYLES_INFO.find((orb) => orb.id === previewStyle) || ORB_STYLES_INFO[0];
  const activeOrb = ORB_STYLES_INFO.find((orb) => orb.id === currentStyle) || ORB_STYLES_INFO[0];
  const isPreviewActive = previewStyle === currentStyle;

  // Si el filtro deja fuera el orbe previsualizado, muestra el primero que coincide.
  useEffect(() => {
    if (!isOpen || filteredStyles.length === 0) return;
    if (!filteredStyles.some((orb) => orb.id === previewStyle)) {
      setPreviewStyle(filteredStyles[0].id);
    }
  }, [filteredStyles, isOpen, previewStyle]);

  // Cada apertura empieza limpia y con el orbe activo seleccionado en la vista previa.
  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setCategory('Todos');
    setPreviewStyle(currentStyle);
    setAnimatedThumbStyle(null);
    const focusTimer = window.setTimeout(() => searchInputRef.current?.focus(), 60);
    return () => window.clearTimeout(focusTimer);
  }, [isOpen]);

  // Bloquea el desplazamiento de la pantalla que queda detrás de la galería.
  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  // Escape para cerrar y foco atrapado dentro de la pestaña mientras está abierta.
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;

      const nodes = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
      );
      const focusable: HTMLElement[] = [];
      nodes?.forEach((element) => {
        if (element.getClientRects().length > 0) focusable.push(element);
      });
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const applyOrb = (style: OrbStyle) => {
    onSelect(style);
    onClose();
  };

  const clearFilters = () => {
    setQuery('');
    setCategory('Todos');
    searchInputRef.current?.focus();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 p-2 backdrop-blur-md sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="orb-gallery-title"
        data-keep-visible-when-idle
        className="animate-fadeIn flex h-[min(94dvh,880px)] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-amber-400/25 bg-[#09090b] text-white shadow-[0_30px_100px_rgba(0,0,0,0.85)] sm:rounded-3xl"
      >
        {/* Cabecera */}
        <header className="flex shrink-0 items-center gap-3 border-b border-white/10 bg-gradient-to-r from-amber-500/10 via-zinc-950 to-zinc-950 px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/15 text-amber-300 shadow-[0_0_24px_rgba(245,158,11,0.15)]">
            <LayoutGrid size={19} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="orb-gallery-title" className="text-base font-bold tracking-tight text-white sm:text-xl">
                Galería de orbes
              </h2>
              <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                {ORB_STYLES_INFO.length} estilos
              </span>
            </div>
            <p className="mt-0.5 hidden text-xs text-gray-400 sm:block">
              Mira cada diseño en miniatura y elige el que más te guste para tu orbe.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/5 text-gray-400 transition-colors hover:border-white/25 hover:bg-white/10 hover:text-white"
            aria-label="Cerrar galería de orbes"
            title="Cerrar (Esc)"
          >
            <X size={18} />
          </button>
        </header>

        {/* Buscador y filtros por categoría */}
        <div className="shrink-0 border-b border-white/10 bg-black/35 px-4 py-3 sm:px-6">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1">
              <label htmlFor="orb-gallery-search" className="sr-only">
                Buscar orbe por nombre o categoría
              </label>
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
              />
              <input
                id="orb-gallery-search"
                ref={searchInputRef}
                type="text"
                role="searchbox"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar por nombre, categoría o descripción..."
                className="h-10 w-full rounded-xl border border-white/10 bg-white/[0.05] pl-9 pr-9 text-sm text-white outline-none transition-colors placeholder:text-gray-500 focus:border-amber-400/60 focus:bg-white/[0.08] focus:ring-2 focus:ring-amber-400/15"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    searchInputRef.current?.focus();
                  }}
                  className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-white/10 hover:text-white"
                  aria-label="Limpiar búsqueda"
                >
                  <X size={14} />
                </button>
              )}
            </div>
            <span className="shrink-0 font-mono text-[11px] text-gray-400" aria-live="polite">
              {filteredStyles.length === ORB_STYLES_INFO.length
                ? `${ORB_STYLES_INFO.length} orbes disponibles`
                : `${filteredStyles.length} de ${ORB_STYLES_INFO.length} orbes`}
            </span>
          </div>

          <div
            className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1"
            role="group"
            aria-label="Filtrar orbes por categoría"
          >
            {CATEGORY_OPTIONS.map((option) => {
              const isSelected = category === option;
              const count = option === 'Todos'
                ? ORB_STYLES_INFO.length
                : ORB_STYLES_INFO.filter((orb) => orb.category === option).length;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setCategory(option)}
                  aria-pressed={isSelected}
                  className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all ${
                    isSelected
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200 shadow-[0_0_14px_rgba(245,158,11,0.12)]'
                      : 'border-white/10 bg-white/[0.04] text-gray-400 hover:border-white/20 hover:bg-white/[0.08] hover:text-white'
                  }`}
                >
                  {option}
                  <span className={`ml-1.5 font-mono text-[9px] ${isSelected ? 'text-amber-300/80' : 'text-gray-500'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Vista previa grande + cuadrícula de miniaturas */}
        <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] lg:grid-cols-[330px_minmax(0,1fr)] lg:grid-rows-1">
          <aside className="flex shrink-0 flex-row items-center gap-3 border-b border-white/10 bg-gradient-to-br from-amber-500/[0.07] via-zinc-950 to-black px-3 py-3 sm:gap-4 sm:px-5 lg:flex-col lg:justify-center lg:gap-3 lg:border-b-0 lg:border-r lg:px-5 lg:py-5 lg:text-center">
            <div className="relative h-[132px] w-[132px] shrink-0 sm:h-[150px] sm:w-[150px] lg:h-[272px] lg:w-full">
              <div className="pointer-events-none absolute left-1/2 top-1/2 h-[220px] w-[220px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400/[0.07] blur-3xl lg:h-[260px] lg:w-[260px]" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="pointer-events-none origin-center scale-[0.5] sm:scale-[0.57] lg:scale-100">
                  <OrbRenderer
                    style={previewStyle}
                    status={systemStatus}
                    isPlaying={isPlaying}
                    volume={volume}
                    track={previewTrack}
                    colors={colors}
                    size={264}
                    initialStep={1.2}
                  />
                </div>
              </div>
            </div>

            <div className="min-w-0 flex-1 lg:flex lg:w-full lg:flex-none lg:flex-col lg:items-center">
              <span className="inline-flex rounded-full border border-amber-400/25 bg-amber-500/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.16em] text-amber-300">
                {previewOrb.category}
              </span>
              <h3 className="mt-1.5 text-sm font-bold leading-tight text-white sm:text-base lg:text-lg">
                {previewOrb.name}
              </h3>
              <p className="mt-1 hidden text-[11px] leading-relaxed text-gray-400 sm:line-clamp-3 lg:mt-2 lg:min-h-[48px]">
                {previewOrb.description}
              </p>
              <button
                type="button"
                onClick={() => applyOrb(previewStyle)}
                disabled={isPreviewActive}
                className={`mt-3 flex h-9 w-full shrink-0 items-center justify-center gap-2 rounded-xl px-3 text-xs font-bold transition-all lg:h-10 ${
                  isPreviewActive
                    ? 'cursor-default border border-emerald-400/30 bg-emerald-500/10 text-emerald-300'
                    : 'cursor-pointer bg-amber-500 text-black shadow-[0_8px_24px_rgba(245,158,11,0.2)] hover:bg-amber-400 active:scale-[0.98]'
                }`}
              >
                {isPreviewActive ? <Check size={15} /> : <Sparkles size={15} />}
                {isPreviewActive ? 'Orbe activo' : 'Usar este orbe'}
              </button>
            </div>
          </aside>

          <div className="min-h-0 overflow-y-auto bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.05),transparent_45%)] p-3 sm:p-4">
            {filteredStyles.length === 0 ? (
              <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-6 text-center">
                <Search size={30} className="mb-3 text-gray-600" />
                <p className="text-sm font-semibold text-gray-200">No encontramos orbes con ese filtro</p>
                <p className="mt-1 text-xs text-gray-500">Prueba con otro nombre o muestra todas las categorías.</p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 cursor-pointer rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-500/25"
                >
                  Limpiar filtros
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 xl:grid-cols-4">
                {filteredStyles.map((orb, index) => {
                  const isActive = orb.id === currentStyle;
                  return (
                    <button
                      key={orb.id}
                      type="button"
                      onClick={() => applyOrb(orb.id)}
                      onMouseEnter={() => {
                        setAnimatedThumbStyle(orb.id);
                        setPreviewStyle(orb.id);
                      }}
                      onMouseLeave={() => setAnimatedThumbStyle(null)}
                      onFocus={() => {
                        setAnimatedThumbStyle(orb.id);
                        setPreviewStyle(orb.id);
                      }}
                      onBlur={() => setAnimatedThumbStyle(null)}
                      aria-label={`Usar ${orb.name}, categoría ${orb.category}${isActive ? '. Orbe activo' : ''}`}
                      aria-pressed={isActive}
                      className={`group flex min-h-[164px] cursor-pointer flex-col items-center rounded-2xl border p-2 text-center outline-none transition-all focus-visible:ring-2 focus-visible:ring-amber-300 sm:min-h-[178px] sm:p-2.5 ${
                        isActive
                          ? 'border-amber-400/80 bg-amber-500/[0.1] shadow-[0_0_20px_rgba(245,158,11,0.15)] ring-1 ring-amber-400/60'
                          : 'border-white/[0.08] bg-white/[0.03] hover:border-amber-400/40 hover:bg-white/[0.06]'
                      }`}
                    >
                      <div className="relative flex h-[108px] w-[108px] shrink-0 items-center justify-center sm:h-[116px] sm:w-[116px]">
                        <OrbRenderer
                          style={orb.id}
                          status={systemStatus}
                          isPlaying={isPlaying}
                          volume={volume}
                          track={previewTrack}
                          colors={colors}
                          size={108}
                          paused={animatedThumbStyle !== orb.id}
                          initialStep={0.6 + index * 0.19}
                          className="sm:scale-[1.074]"
                        />
                        {isActive && (
                          <span className="absolute right-0 top-0 flex h-5 w-5 items-center justify-center rounded-full border border-amber-200 bg-amber-400 text-black shadow-md">
                            <Check size={12} strokeWidth={3} />
                          </span>
                        )}
                      </div>
                      <span className={`mt-1.5 line-clamp-2 min-h-[30px] text-[11px] font-bold leading-[1.28] sm:text-xs ${
                        isActive ? 'text-amber-200' : 'text-gray-100 group-hover:text-white'
                      }`}>
                        {orb.name}
                      </span>
                      <span className="mt-0.5 max-w-full truncate text-[9px] font-medium text-gray-500">
                        {orb.category}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Pie de la galería */}
        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-black/45 px-4 py-2.5 text-[10px] text-gray-500 sm:px-6">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-amber-400" />
            <span className="truncate">
              Pasa el cursor para previsualizar y haz clic en una miniatura para aplicarla.
            </span>
          </span>
          <span className="hidden shrink-0 font-mono sm:inline">Activo: {activeOrb.name}</span>
        </footer>
      </section>
    </div>,
    document.body
  );
};
