import { Activity } from 'lucide-react';
import { useMemo } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import type { HeatTreatmentRegime, SteelGrade } from '../../types/steel';
import {
  buildThermalCycle,
  getAvailableCycleModes,
  type CycleMode,
  type SegmentKind,
} from '../../utils/cycleChartBuilder';

interface HeatTreatmentCycleChartProps {
  steel: SteelGrade;
  selectedMode: CycleMode;
  onModeChange?: (mode: CycleMode) => void;
  regime?: HeatTreatmentRegime | null;
  forPrint?: boolean;
}

const SEGMENT_STROKE: Record<SegmentKind, string> = {
  heating: '#f97316',
  soaking: '#ea580c',
  cooling: '#0ea5e9',
  tempering: '#f59e0b',
};

const COOLING_TEXT_COLOR: Record<'water' | 'oil' | 'air' | 'furnace', string> = {
  water: '#0284c7',
  oil: '#0891b2',
  air: '#64748b',
  furnace: '#64748b',
};

export function HeatTreatmentCycleChart({
  steel,
  selectedMode,
  onModeChange,
  regime,
  forPrint = false,
}: HeatTreatmentCycleChartProps) {
  const { t } = useLanguage();
  const availableModes = useMemo(() => getAvailableCycleModes(steel), [steel]);

  const effectiveMode = availableModes.includes(selectedMode)
    ? selectedMode
    : availableModes[0];

  const cycle = useMemo(
    () => buildThermalCycle(steel, effectiveMode, t, regime),
    [steel, effectiveMode, t, regime]
  );

  // SVG Coordinate Geometry
  const width = 760;
  const height = forPrint ? 178 : 275;
  const padLeft = 56;
  const padRight = 96;
  const padTop = 30;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const mapX = (xPct: number) => padLeft + (xPct / 100) * plotW;
  const mapY = (tempC: number) => padTop + plotH - (Math.max(0, tempC) / cycle.yMax) * plotH;

  // Y ticks every 200 °C
  const yTicks: number[] = [];
  for (let tick = 0; tick <= cycle.yMax; tick += 200) {
    yTicks.push(tick);
  }

  // Critical temperature reference lines (with vertical collision nudge if Ac1 & Ac3 are close)
  const ct = steel.criticalTemperatures;
  const refLines: { label: string; tempC: number; color: string; yOffset: number }[] = [];
  if (ct.ac3 !== null) {
    refLines.push({
      label: `${ct.ac3Label ?? 'Ac3'} ${ct.ac3}°C`,
      tempC: ct.ac3,
      color: '#ef4444',
      yOffset: 0,
    });
  }
  if (ct.ac1 !== null) {
    const closeToAc3 = ct.ac3 !== null && Math.abs(mapY(ct.ac1) - mapY(ct.ac3)) < 14;
    refLines.push({
      label: `Ac1 ${ct.ac1}°C`,
      tempC: ct.ac1,
      color: '#f59e0b',
      yOffset: closeToAc3 ? 11 : 0,
    });
  }
  if (ct.ms !== null && ct.ms > 0) {
    refLines.push({
      label: `Ms ${ct.ms}°C`,
      tempC: ct.ms,
      color: '#38bdf8',
      yOffset: 0,
    });
  }

  // Build individual colored segments
  const segments = cycle.points.slice(1).map((pt, idx) => {
    const prev = cycle.points[idx];
    return {
      x1: mapX(prev.x),
      y1: mapY(prev.tempC),
      x2: mapX(pt.x),
      y2: mapY(pt.tempC),
      kind: pt.segmentKind ?? 'heating',
    };
  });

  // Subtle area fill path beneath curve
  const areaPath = [
    `M ${mapX(cycle.points[0].x)} ${mapY(0)}`,
    ...cycle.points.map((p) => `L ${mapX(p.x)} ${mapY(p.tempC)}`),
    `L ${mapX(cycle.points[cycle.points.length - 1].x)} ${mapY(0)}`,
    'Z',
  ].join(' ');

  const svgContent = (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-auto w-full select-none"
      role="img"
      aria-label={`${t.cycleChart.title} — ${steel.primaryName}`}
    >
      <defs>
        <linearGradient id={`cycleFill-${steel.id}-${forPrint ? 'p' : 's'}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f97316" stopOpacity={forPrint ? '0.14' : '0.18'} />
          <stop offset="100%" stopColor="#f97316" stopOpacity="0.01" />
        </linearGradient>
      </defs>

      {/* Horizontal gridlines + Y labels */}
      {yTicks.map((tick) => {
        const y = mapY(tick);
        return (
          <g key={tick}>
            <line
              x1={padLeft}
              y1={y}
              x2={padLeft + plotW}
              y2={y}
              stroke="currentColor"
              strokeOpacity={forPrint ? 0.14 : 0.1}
              strokeWidth="1"
            />
            <text
              x={padLeft - 8}
              y={y + 3.5}
              textAnchor="end"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
              fill="currentColor"
              opacity={forPrint ? 0.8 : 0.55}
            >
              {tick}
            </text>
          </g>
        );
      })}

      {/* Austenitic Carbide Sensitization Band (450-850 °C) */}
      {cycle.showSensitizationBand && (
        <g>
          <rect
            x={padLeft}
            y={mapY(850)}
            width={plotW}
            height={mapY(450) - mapY(850)}
            fill="#ef4444"
            fillOpacity={forPrint ? 0.08 : 0.1}
          />
          <text
            x={padLeft + 8}
            y={mapY(650) + 4}
            fontSize="10"
            fontFamily="Inter, sans-serif"
            fontWeight="600"
            fill={forPrint ? '#b91c1c' : '#f87171'}
          >
            {t.cycleChart.sensitizationBand}
          </text>
        </g>
      )}

      {/* Critical Temperature Dashed Reference Lines */}
      {refLines.map((line) => {
        const y = mapY(line.tempC);
        return (
          <g key={line.label}>
            <line
              x1={padLeft}
              y1={y}
              x2={padLeft + plotW}
              y2={y}
              stroke={line.color}
              strokeWidth="1.2"
              strokeDasharray="5 4"
              opacity={forPrint ? 0.9 : 0.78}
            />
            <text
              x={padLeft + plotW + 6}
              y={y + 3.5 + line.yOffset}
              textAnchor="start"
              fontSize="10"
              fontWeight="600"
              fontFamily="JetBrains Mono, monospace"
              fill={line.color}
            >
              {line.label}
            </text>
          </g>
        );
      })}

      {/* Axes */}
      <line
        x1={padLeft}
        y1={padTop}
        x2={padLeft}
        y2={padTop + plotH}
        stroke="currentColor"
        strokeOpacity={forPrint ? 0.45 : 0.3}
        strokeWidth="1.2"
      />
      <line
        x1={padLeft}
        y1={padTop + plotH}
        x2={padLeft + plotW}
        y2={padTop + plotH}
        stroke="currentColor"
        strokeOpacity={forPrint ? 0.45 : 0.3}
        strokeWidth="1.2"
      />

      {/* Area fill beneath thermal curve */}
      <path d={areaPath} fill={`url(#cycleFill-${steel.id}-${forPrint ? 'p' : 's'})`} />

      {/* Thermal Trajectory Segments */}
      {segments.map((seg, i) => (
        <line
          key={i}
          x1={seg.x1}
          y1={seg.y1}
          x2={seg.x2}
          y2={seg.y2}
          stroke={SEGMENT_STROKE[seg.kind]}
          strokeWidth={forPrint ? 2.6 : 3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}

      {/* Plateau Nodes */}
      {cycle.points.map((pt, idx) =>
        idx === 0 || idx === cycle.points.length - 1 ? null : (
          <circle
            key={idx}
            cx={mapX(pt.x)}
            cy={mapY(pt.tempC)}
            r={forPrint ? 2.5 : 3}
            fill={SEGMENT_STROKE[pt.segmentKind ?? 'heating']}
          />
        )
      )}

      {/* Stage & Temperature Annotations above plateaus (auto-flips below plateau if Ac1/Ac3 would overlap) */}
      {cycle.annotations.map((ann, idx) => {
        const rawCx = mapX(ann.x);
        const cx = Math.min(padLeft + plotW - 56, Math.max(padLeft + 46, rawCx));
        const cy = mapY(ann.tempC);

        let yTemp = Math.max(padTop + 10, cy - 8);
        let yTitle = Math.max(padTop - 2, cy - 20);

        // Prevent Ac1 / Ac3 horizontal dashed lines from cutting across tempering labels
        if (ann.kind === 'tempering') {
          const collidesAbove = refLines.some((rl) => {
            const ry = mapY(rl.tempC);
            return ry >= yTitle - 10 && ry <= yTemp + 4;
          });
          const spaceBelow = padTop + plotH - cy;
          if (collidesAbove && spaceBelow >= 34) {
            yTitle = cy + 14;
            yTemp = cy + 25;
          }
        }

        const pillWidth = Math.max(ann.title.length * 5.2, ann.tempLabel.length * 6.2) + 12;
        const pillTop = yTitle - 9.5;
        const pillHeight = yTemp - yTitle + 13;

        return (
          <g key={idx}>
            <rect
              x={cx - pillWidth / 2}
              y={pillTop}
              width={pillWidth}
              height={pillHeight}
              rx={3}
              className={forPrint ? 'fill-white' : 'fill-slate-50 dark:fill-slate-950'}
              fillOpacity={0.88}
            />
            <text
              x={cx}
              y={yTitle}
              textAnchor="middle"
              fontSize="9"
              fontWeight="600"
              fontFamily="Inter, sans-serif"
              fill="currentColor"
              opacity={forPrint ? 0.88 : 0.78}
            >
              {ann.title}
            </text>
            <text
              x={cx}
              y={yTemp}
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
              fill={ann.kind === 'tempering' ? '#d97706' : '#ea580c'}
            >
              {ann.tempLabel}
            </text>
          </g>
        );
      })}

      {/* Cooling Medium Labels */}
      {cycle.coolingLabels.map((cl, idx) => (
        <text
          key={idx}
          x={mapX(cl.x)}
          y={mapY(cl.tempC)}
          textAnchor="start"
          fontSize="10"
          fontWeight="600"
          fontFamily="Inter, sans-serif"
          fill={forPrint ? COOLING_TEXT_COLOR[cl.kind] : cl.kind === 'water' || cl.kind === 'oil' ? '#38bdf8' : '#94a3b8'}
        >
          {cl.label}
        </text>
      ))}

      {/* Axis Titles */}
      <text
        x={14}
        y={padTop + plotH / 2}
        textAnchor="middle"
        fontSize="10"
        fontWeight="600"
        fontFamily="Inter, sans-serif"
        fill="currentColor"
        opacity={forPrint ? 0.8 : 0.6}
        transform={`rotate(-90 14 ${padTop + plotH / 2})`}
      >
        {t.cycleChart.yAxisTemp}
      </text>
      <text
        x={padLeft + plotW / 2}
        y={height - 8}
        textAnchor="middle"
        fontSize="10"
        fontWeight="600"
        fontFamily="Inter, sans-serif"
        fill="currentColor"
        opacity={forPrint ? 0.8 : 0.6}
      >
        {t.cycleChart.xAxisTime} →
      </text>
    </svg>
  );

  if (forPrint) {
    return (
      <div className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-slate-900">
        {svgContent}
      </div>
    );
  }

  return (
    <section className="rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 dark:border-slate-800/90 dark:bg-slate-900/70">
      <div className="mb-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <Activity className="h-4 w-4 text-orange-500" />
            {t.cycleChart.title}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {t.cycleChart.subtitle}
          </p>
        </div>

        {/* Process Mode Selector Pills */}
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-950/90">
          {availableModes.map((mode) => {
            const isActive = mode === effectiveMode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => onModeChange?.(mode)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-orange-500 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {t.cycleChart.modes[mode]}
              </button>
            );
          })}
        </div>
      </div>

      {/* SVG Canvas */}
      <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-2 text-slate-700 dark:border-slate-800/80 dark:bg-slate-950/80 dark:text-slate-300">
        {svgContent}
      </div>
    </section>
  );
}
