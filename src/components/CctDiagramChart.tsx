import { useMemo } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  formatCoolingRate,
  sampleCoolingCurve,
  type CctDiagramSpec,
  type CctPhaseKey,
  type CctPhaseRegion,
  type SimulationOutcome,
} from '../data/cctDiagrams';

interface CctDiagramChartProps {
  spec: CctDiagramSpec;
  outcome: SimulationOutcome;
  coolingRateCPerSec: number;
}

const PHASE_REGION_STYLE: Record<
  CctPhaseKey,
  { fillId: string; stroke: string; text: string }
> = {
  ferrite: {
    fillId: 'cctFerriteGrad',
    stroke: '#7dd3fc',
    text: '#bae6fd',
  },
  pearlite: {
    fillId: 'cctPearliteGrad',
    stroke: '#38bdf8',
    text: '#e0f2fe',
  },
  bainite: {
    fillId: 'cctBainiteGrad',
    stroke: '#34d399',
    text: '#a7f3d0',
  },
};

const HIGHLIGHT_STROKE: Record<CctPhaseKey | 'martensite', string> = {
  ferrite: '#7dd3fc',
  pearlite: '#38bdf8',
  bainite: '#34d399',
  martensite: '#fb923c',
};

function buildSmoothSpline(pts: [number, number][], close = false): string {
  if (pts.length < 2) return '';
  const d: string[] = [`M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`];

  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];

    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = p2[1] - (p3[1] - p1[1]) / 6;

    d.push(
      `C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`
    );
  }
  if (close) d.push('Z');
  return d.join(' ');
}

function buildPolyline(pts: [number, number][]): string {
  if (pts.length < 2) return '';
  return pts
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
    .join(' ');
}

export function CctDiagramChart({
  spec,
  outcome,
  coolingRateCPerSec,
}: CctDiagramChartProps) {
  const { lang, t } = useLanguage();

  const width = 820;
  const height = 470;
  const padLeft = 60;
  const padRight = 78;
  const padTop = 30;
  const padBottom = 68;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const mapX = (tSec: number) => {
    const clampedLog = Math.max(0, Math.min(6, Math.log10(Math.max(1, tSec))));
    return padLeft + (clampedLog / 6) * plotW;
  };
  const mapY = (tempC: number) => {
    const clampedT = Math.max(0, Math.min(spec.yMax, tempC));
    return padTop + plotH - (clampedT / spec.yMax) * plotH;
  };

  const logDecades = [0, 1, 2, 3, 4, 5, 6];
  const minorGridXs = useMemo(() => {
    const xs: number[] = [];
    for (let dec = 0; dec < 6; dec++) {
      for (let m = 2; m <= 9; m++) {
        xs.push(padLeft + ((dec + Math.log10(m)) / 6) * plotW);
      }
    }
    return xs;
  }, [plotW]);

  const timeLandmarks = [
    { sec: 60, label: t.simulator.timeMarks.oneMin },
    { sec: 3600, label: t.simulator.timeMarks.oneHour },
    { sec: 86400, label: t.simulator.timeMarks.oneDay },
    { sec: 604800, label: t.simulator.timeMarks.oneWeek },
  ];

  const yStep = spec.yMax >= 1100 ? 200 : 100;
  const yTicks: number[] = [];
  for (let tick = 0; tick <= spec.yMax; tick += yStep) {
    yTicks.push(tick);
  }

  const regionPaths = useMemo(() => {
    return spec.regions.map((reg: CctPhaseRegion) => {
      const startScreen: [number, number][] = reg.startBoundary.map(([tSec, temp]) => [
        mapX(tSec),
        mapY(temp),
      ]);
      const finishScreen: [number, number][] = [...reg.finishBoundary]
        .reverse()
        .map(([tSec, temp]) => [mapX(tSec), mapY(temp)]);

      const startSpline = buildSmoothSpline(startScreen, false);
      const finishSpline = buildSmoothSpline(finishScreen, false).replace(/^M/, 'L');
      const closedPath = `${startSpline} ${finishSpline} Z`;

      return {
        region: reg,
        closedPath,
        startStrokePath: startSpline,
        labelX: mapX(reg.labelPos[0]),
        labelY: mapY(reg.labelPos[1]),
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec]);

  const refCurvePaths = useMemo(() => {
    return spec.referenceCurves.map((rc) => {
      const pts = sampleCoolingCurve(spec.austenitizeTempC, rc.rateCPerSec, 100).filter(
        (p) => p.tempC >= 22
      );
      const screenPts: [number, number][] = pts.map((p) => [mapX(p.tSec), mapY(p.tempC)]);
      const labelTargetT = Math.min(spec.austenitizeTempC - 80, Math.round(spec.yMax * 0.76));
      const labelPt =
        pts.find((p) => p.tempC <= labelTargetT) ?? pts[Math.floor(pts.length * 0.25)];
      return {
        rc,
        path: buildPolyline(screenPts),
        labelX: labelPt ? mapX(labelPt.tSec) : padLeft + 60,
        labelY: labelPt ? mapY(labelPt.tempC) : padTop + 60,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec]);

  const activeCurvePath = useMemo(() => {
    const screenPts: [number, number][] = outcome.samples
      .filter((p) => p.tempC >= 22)
      .map((p) => [mapX(p.tSec), mapY(p.tempC)]);
    return buildPolyline(screenPts);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outcome.samples, spec.yMax]);

  const highlightPaths = useMemo(() => {
    return outcome.highlights.map((seg) => {
      const screenPts: [number, number][] = seg.points
        .filter(([, temp]) => temp >= 22)
        .map(([tSec, temp]) => [mapX(tSec), mapY(temp)]);
      return {
        kind: seg.kind,
        path: buildPolyline(screenPts),
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outcome.highlights, spec.yMax]);

  const rateAnchor = useMemo(() => {
    const targetT = Math.max(spec.ac1 - 40, spec.austenitizeTempC - 110);
    const found =
      outcome.samples.find((p) => p.tempC <= targetT) ??
      outcome.samples[Math.floor(outcome.samples.length * 0.2)];
    const rawX = found ? mapX(found.tSec) : padLeft + 80;
    const rawY = found ? mapY(found.tempC) : padTop + 70;
    return {
      x: Math.min(padLeft + plotW - 44, Math.max(padLeft + 44, rawX)),
      y: Math.max(padTop + 18, rawY - 12),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outcome.samples, spec]);

  const footAnchor = useMemo(() => {
    const found =
      outcome.samples.find((p) => p.tempC <= 55) ??
      outcome.samples[outcome.samples.length - 1];
    const rawX = found ? mapX(found.tSec) : padLeft + plotW * 0.5;
    const labelText = outcome.microstructureLabel[lang];
    const halfW = Math.max(48, labelText.length * 3.8 + 14);
    return {
      x: Math.min(padLeft + plotW - halfW, Math.max(padLeft + halfW, rawX)),
      y: mapY(34),
      width: halfW * 2,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outcome.samples, outcome.microstructureLabel, lang, spec.yMax]);

  const showAc3Separate = Math.abs(spec.ac3 - spec.ac1) >= 20;

  return (
    <div className="overflow-hidden rounded-xl border border-sky-900/70 bg-gradient-to-b from-[#061322] to-[#0a1d33] p-3 shadow-[0_0_32px_rgba(6,19,34,0.45)] sm:p-4">
      {/* Compact Legend Strip */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-sky-900/60 pb-2 text-[11px] text-sky-200/80">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-medium text-sky-100">
            <span className="inline-block h-0.5 w-5 border-t-2 border-dashed border-sky-100" />
            {t.simulator.activeCurveLegend}:{' '}
            <strong className="font-mono text-orange-400">
              {formatCoolingRate(coolingRateCPerSec)}
            </strong>
          </span>
          <span className="inline-flex items-center gap-1.5 text-sky-300/70">
            <span className="inline-block h-0.5 w-4 border-t border-dashed border-sky-400/50" />
            {t.simulator.refCurvesLegend}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 font-mono text-[10px]">
          <span className="inline-flex items-center gap-1 text-orange-300">
            <span className="h-2 w-2 rounded-full bg-orange-400 shadow-[0_0_8px_#fb923c]" />
            Ms→Mf
          </span>
          {spec.regions.some((r) => r.key === 'bainite') && (
            <span className="inline-flex items-center gap-1 text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              Bainite
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-sky-300">
            <span className="h-2 w-2 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8]" />
            Pearlite
          </span>
        </div>
      </div>

      {/* Main Responsive Interactive SVG */}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full select-none"
        role="img"
        aria-label={`CCT Diagram — ${spec.displayLabel}`}
      >
        <defs>
          <linearGradient id="cctFerriteGrad" x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0.10" />
          </linearGradient>
          <linearGradient id="cctPearliteGrad" x1="0" y1="0" x2="1" y2="0.5">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#0369a1" stopOpacity="0.14" />
          </linearGradient>
          <linearGradient id="cctBainiteGrad" x1="0" y1="0" x2="1" y2="0.5">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.30" />
            <stop offset="100%" stopColor="#047857" stopOpacity="0.12" />
          </linearGradient>
          <filter id="cctGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.4" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <clipPath id="cctPlotClip">
            <rect x={padLeft} y={padTop} width={plotW} height={plotH} />
          </clipPath>
        </defs>

        {/* Plot Frame Background */}
        <rect
          x={padLeft}
          y={padTop}
          width={plotW}
          height={plotH}
          fill="#071729"
          stroke="#1e3a5f"
          strokeWidth="1.2"
        />

        {/* Minor Logarithmic Vertical Gridlines */}
        {minorGridXs.map((x, idx) => (
          <line
            key={`min-${idx}`}
            x1={x}
            y1={padTop}
            x2={x}
            y2={padTop + plotH}
            stroke="#38bdf8"
            strokeOpacity="0.08"
            strokeWidth="0.75"
          />
        ))}

        {/* Major Logarithmic Vertical Gridlines (1 .. 10^6 s) */}
        {logDecades.map((dec) => {
          const x = padLeft + (dec / 6) * plotW;
          return (
            <g key={`dec-${dec}`}>
              <line
                x1={x}
                y1={padTop}
                x2={x}
                y2={padTop + plotH}
                stroke="#38bdf8"
                strokeOpacity="0.22"
                strokeWidth="1"
              />
              <text
                x={x}
                y={padTop + plotH + 17}
                textAnchor="middle"
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
                fill="#bae6fd"
              >
                {dec === 0 ? (
                  '1'
                ) : dec === 1 ? (
                  '10'
                ) : (
                  <>
                    10
                    <tspan dy="-4" fontSize="8">
                      {dec}
                    </tspan>
                  </>
                )}
              </text>
            </g>
          );
        })}

        {/* Quick-Read Bottom Time Landmarks (1 min, 1 hr, 1 day, 1 week) */}
        {timeLandmarks.map((lm) => {
          const x = mapX(lm.sec);
          return (
            <g key={lm.sec}>
              <line
                x1={x}
                y1={padTop + plotH}
                x2={x}
                y2={padTop + plotH + 5}
                stroke="#f97316"
                strokeWidth="1.4"
              />
              <line
                x1={x}
                y1={padTop}
                x2={x}
                y2={padTop + plotH}
                stroke="#f97316"
                strokeOpacity="0.14"
                strokeDasharray="2 5"
                strokeWidth="0.85"
              />
              <text
                x={x}
                y={padTop + plotH + 34}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="600"
                fontFamily="Inter, sans-serif"
                fill="#fdba74"
              >
                {lm.label}
              </text>
            </g>
          );
        })}

        {/* Horizontal Temperature Gridlines & Y Labels */}
        {yTicks.map((tick) => {
          const y = mapY(tick);
          return (
            <g key={`y-${tick}`}>
              <line
                x1={padLeft}
                y1={y}
                x2={padLeft + plotW}
                y2={y}
                stroke="#38bdf8"
                strokeOpacity="0.16"
                strokeWidth="0.9"
              />
              <text
                x={padLeft - 8}
                y={y + 3.5}
                textAnchor="end"
                fontSize="10.5"
                fontFamily="JetBrains Mono, monospace"
                fill="#bae6fd"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Clipped Interior: Phase Regions, Critical Lines, Reference & Active Cooling Curves */}
        <g clipPath="url(#cctPlotClip)">
          {regionPaths.map(({ region, closedPath, startStrokePath, labelX, labelY }) => {
            const style = PHASE_REGION_STYLE[region.key];
            return (
              <g key={region.key}>
                <path
                  d={closedPath}
                  fill={`url(#${style.fillId})`}
                  stroke={style.stroke}
                  strokeOpacity="0.55"
                  strokeWidth="1.2"
                />
                <path
                  d={startStrokePath}
                  fill="none"
                  stroke={style.stroke}
                  strokeWidth="2"
                  strokeOpacity="0.9"
                />
                <text
                  x={labelX}
                  y={labelY}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="700"
                  fontFamily="Inter, sans-serif"
                  fill={style.text}
                  style={{ textShadow: '0 1px 6px rgba(6,19,34,0.95)' }}
                >
                  {region.label[lang]}
                </text>
              </g>
            );
          })}

          {showAc3Separate && (
            <line
              x1={padLeft}
              y1={mapY(spec.ac3)}
              x2={padLeft + plotW}
              y2={mapY(spec.ac3)}
              stroke="#fb7185"
              strokeWidth="1.3"
              strokeDasharray="6 4"
              strokeOpacity="0.88"
            />
          )}
          <line
            x1={padLeft}
            y1={mapY(spec.ac1)}
            x2={padLeft + plotW}
            y2={mapY(spec.ac1)}
            stroke="#fbbf24"
            strokeWidth="1.3"
            strokeDasharray="6 4"
            strokeOpacity="0.88"
          />

          <line
            x1={padLeft}
            y1={mapY(spec.ms)}
            x2={padLeft + plotW}
            y2={mapY(spec.ms)}
            stroke="#38bdf8"
            strokeWidth="1.3"
            strokeOpacity="0.85"
          />
          {spec.m50 > 0 && (
            <line
              x1={padLeft}
              y1={mapY(spec.m50)}
              x2={padLeft + plotW}
              y2={mapY(spec.m50)}
              stroke="#60a5fa"
              strokeWidth="1"
              strokeDasharray="4 4"
              strokeOpacity="0.65"
            />
          )}
          {spec.mf > 0 && (
            <line
              x1={padLeft}
              y1={mapY(spec.mf)}
              x2={padLeft + plotW}
              y2={mapY(spec.mf)}
              stroke="#818cf8"
              strokeWidth="1.1"
              strokeOpacity="0.75"
            />
          )}

          {refCurvePaths.map(({ rc, path, labelX, labelY }) => (
            <g key={rc.label}>
              <path
                d={path}
                fill="none"
                stroke="#7dd3fc"
                strokeOpacity="0.28"
                strokeWidth="1.25"
                strokeDasharray="4 4"
              />
              <text
                x={labelX + 5}
                y={labelY - 4}
                fontSize="9"
                fontFamily="JetBrains Mono, monospace"
                fill="#7dd3fc"
                opacity="0.52"
              >
                {rc.label}
              </text>
            </g>
          ))}

          <path
            d={activeCurvePath}
            fill="none"
            stroke="#f0f9ff"
            strokeWidth="2"
            strokeDasharray="6 4"
            strokeOpacity="0.92"
          />

          {highlightPaths.map((hl, idx) => (
            <path
              key={`${hl.kind}-${idx}`}
              d={hl.path}
              fill="none"
              stroke={HIGHLIGHT_STROKE[hl.kind]}
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              filter="url(#cctGlow)"
            />
          ))}
        </g>

        {/* Right-Margin Critical Temperature Labels */}
        {showAc3Separate && (
          <text
            x={padLeft + plotW + 6}
            y={mapY(spec.ac3) + 3.5}
            fontSize="10"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
            fill="#fb7185"
          >
            {spec.ac3Label} {spec.ac3}°
          </text>
        )}
        <text
          x={padLeft + plotW + 6}
          y={
            mapY(spec.ac1) +
            (showAc3Separate && Math.abs(mapY(spec.ac1) - mapY(spec.ac3)) < 14 ? 12 : 3.5)
          }
          fontSize="10"
          fontWeight="700"
          fontFamily="JetBrains Mono, monospace"
          fill="#fbbf24"
        >
          Ac1 {spec.ac1}°
        </text>
        <text
          x={padLeft + plotW + 6}
          y={mapY(spec.ms) + 3.5}
          fontSize="10"
          fontWeight="700"
          fontFamily="JetBrains Mono, monospace"
          fill="#38bdf8"
        >
          Ms {spec.ms}°
        </text>
        {spec.m50 > 0 && (
          <text
            x={padLeft + plotW + 6}
            y={mapY(spec.m50) + 3.5}
            fontSize="9.5"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
            fill="#93c5fd"
          >
            M50 {spec.m50}°
          </text>
        )}
        {spec.mf > 0 ? (
          <text
            x={padLeft + plotW + 6}
            y={mapY(spec.mf) + 3.5}
            fontSize="9.5"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
            fill="#a5b4fc"
          >
            Mf {spec.mf}°
          </text>
        ) : (
          <text
            x={padLeft + plotW + 6}
            y={padTop + plotH - 2}
            fontSize="9"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
            fill="#a5b4fc"
          >
            Mf {spec.mf}°
          </text>
        )}

        {/* Active Curve Cooling Rate Pill */}
        <g>
          <rect
            x={rateAnchor.x - 36}
            y={rateAnchor.y - 11}
            width={72}
            height={17}
            rx={4}
            fill="#061322"
            fillOpacity="0.92"
            stroke="#f97316"
            strokeWidth="1.2"
          />
          <text
            x={rateAnchor.x}
            y={rateAnchor.y + 1}
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
            fill="#fb923c"
          >
            {formatCoolingRate(coolingRateCPerSec)}
          </text>
        </g>

        {/* Active Curve Footer Microstructure Badge */}
        <g>
          <rect
            x={footAnchor.x - footAnchor.width / 2}
            y={footAnchor.y - 12}
            width={footAnchor.width}
            height={20}
            rx={5}
            fill="#061322"
            fillOpacity="0.94"
            stroke="#38bdf8"
            strokeWidth="1.2"
          />
          <text
            x={footAnchor.x}
            y={footAnchor.y + 1.5}
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="700"
            fontFamily="Inter, sans-serif"
            fill="#e0f2fe"
          >
            {outcome.microstructureLabel[lang]}
          </text>
        </g>

        {/* Axis Titles */}
        <text
          x={16}
          y={padTop + plotH / 2}
          textAnchor="middle"
          fontSize="11"
          fontWeight="600"
          fontFamily="Inter, sans-serif"
          fill="#93c5fd"
          transform={`rotate(-90 16 ${padTop + plotH / 2})`}
        >
          {t.simulator.yAxisTemp}
        </text>
        <text
          x={padLeft + plotW / 2}
          y={height - 12}
          textAnchor="middle"
          fontSize="11"
          fontWeight="600"
          fontFamily="Inter, sans-serif"
          fill="#93c5fd"
        >
          {t.simulator.xAxisTime} →
        </text>
      </svg>
    </div>
  );
}
