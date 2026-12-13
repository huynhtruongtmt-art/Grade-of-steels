import { useMemo, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  formatHoldDuration,
  type MicrostructureCardKey,
  type TttDiagramSpec,
  type TttSimulationOutcome,
} from '../data/tttDiagrams';

interface TttDiagramChartProps {
  spec: TttDiagramSpec;
  outcome: TttSimulationOutcome;
  onSelectHoldTemp?: (tempC: number) => void;
}

const MICROSTRUCTURE_ORDER: MicrostructureCardKey[] = [
  'coarse_pearlite',
  'fine_pearlite',
  'upper_bainite',
  'lower_bainite',
];

const CARD_ACCENT: Record<
  MicrostructureCardKey,
  { stroke: string; bandFill: string; badgeText: string }
> = {
  coarse_pearlite: {
    stroke: '#38bdf8',
    bandFill: 'rgba(56, 189, 248, 0.16)',
    badgeText: '#7dd3fc',
  },
  fine_pearlite: {
    stroke: '#22d3ee',
    bandFill: 'rgba(34, 211, 238, 0.16)',
    badgeText: '#67e8f9',
  },
  upper_bainite: {
    stroke: '#34d399',
    bandFill: 'rgba(52, 211, 153, 0.16)',
    badgeText: '#6ee7b7',
  },
  lower_bainite: {
    stroke: '#10b981',
    bandFill: 'rgba(16, 185, 129, 0.20)',
    badgeText: '#a7f3d0',
  },
};

function buildSmoothSpline(pts: [number, number][]): string {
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
  return d.join(' ');
}

/** Pure-SVG metallographic microstructure pattern artwork rendered inside a 64x64 box */
function MicrostructureArtwork({
  kind,
  uid,
}: {
  kind: MicrostructureCardKey;
  uid: string;
}) {
  const clipId = `ms-clip-${uid}-${kind}`;
  const grain1 = `ms-g1-${uid}-${kind}`;
  const grain2 = `ms-g2-${uid}-${kind}`;
  const grain3 = `ms-g3-${uid}-${kind}`;

  if (kind === 'coarse_pearlite') {
    return (
      <g>
        <defs>
          <clipPath id={clipId}>
            <rect x="0" y="0" width="64" height="64" rx="5" />
          </clipPath>
          <clipPath id={grain1}>
            <polygon points="0,0 38,0 28,38 0,34" />
          </clipPath>
          <clipPath id={grain2}>
            <polygon points="38,0 64,0 64,44 28,38" />
          </clipPath>
          <clipPath id={grain3}>
            <polygon points="0,34 28,38 64,44 64,64 0,64" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          <rect x="0" y="0" width="64" height="64" fill="#d8e3ee" />
          {/* Grain 1: wide parallel lamellae at ~20° */}
          <g clipPath={`url(#${grain1})`} transform="rotate(20 20 18)">
            {Array.from({ length: 10 }).map((_, i) => (
              <line
                key={i}
                x1="-20"
                y1={-12 + i * 7.5}
                x2="75"
                y2={-12 + i * 7.5}
                stroke="#1e293b"
                strokeWidth="3.1"
              />
            ))}
          </g>
          {/* Grain 2: wide parallel lamellae at ~-48° */}
          <g clipPath={`url(#${grain2})`} transform="rotate(-48 48 20)">
            {Array.from({ length: 10 }).map((_, i) => (
              <line
                key={i}
                x1="-15"
                y1={-14 + i * 7.5}
                x2="85"
                y2={-14 + i * 7.5}
                stroke="#27364a"
                strokeWidth="3.0"
              />
            ))}
          </g>
          {/* Grain 3: wide parallel lamellae at ~72° */}
          <g clipPath={`url(#${grain3})`} transform="rotate(72 32 52)">
            {Array.from({ length: 11 }).map((_, i) => (
              <line
                key={i}
                x1="-25"
                y1={8 + i * 7.5}
                x2="90"
                y2={8 + i * 7.5}
                stroke="#1e293b"
                strokeWidth="3.1"
              />
            ))}
          </g>
          {/* Grain boundaries */}
          <polyline
            points="38,0 28,38 0,34"
            fill="none"
            stroke="#0f172a"
            strokeWidth="1.2"
          />
          <line x1="28" y1="38" x2="64" y2="44" stroke="#0f172a" strokeWidth="1.2" />
        </g>
      </g>
    );
  }

  if (kind === 'fine_pearlite') {
    return (
      <g>
        <defs>
          <clipPath id={clipId}>
            <rect x="0" y="0" width="64" height="64" rx="5" />
          </clipPath>
          <clipPath id={grain1}>
            <polygon points="0,0 32,0 36,30 0,36" />
          </clipPath>
          <clipPath id={grain2}>
            <polygon points="32,0 64,0 64,34 36,30" />
          </clipPath>
          <clipPath id={grain3}>
            <polygon points="0,36 36,30 64,34 64,64 0,64" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          <rect x="0" y="0" width="64" height="64" fill="#cbd5e1" />
          <g clipPath={`url(#${grain1})`} transform="rotate(-18 18 18)">
            {Array.from({ length: 24 }).map((_, i) => (
              <line
                key={i}
                x1="-20"
                y1={-16 + i * 2.9}
                x2="75"
                y2={-16 + i * 2.9}
                stroke="#1e293b"
                strokeWidth="1.25"
              />
            ))}
          </g>
          <g clipPath={`url(#${grain2})`} transform="rotate(42 48 16)">
            {Array.from({ length: 24 }).map((_, i) => (
              <line
                key={i}
                x1="-10"
                y1={-18 + i * 2.9}
                x2="86"
                y2={-18 + i * 2.9}
                stroke="#0f172a"
                strokeWidth="1.2"
              />
            ))}
          </g>
          <g clipPath={`url(#${grain3})`} transform="rotate(82 32 48)">
            {Array.from({ length: 26 }).map((_, i) => (
              <line
                key={i}
                x1="-15"
                y1={-8 + i * 2.9}
                x2="85"
                y2={-8 + i * 2.9}
                stroke="#1e293b"
                strokeWidth="1.25"
              />
            ))}
          </g>
          <polyline
            points="32,0 36,30 0,36"
            fill="none"
            stroke="#0f172a"
            strokeWidth="1.1"
          />
          <line x1="36" y1="30" x2="64" y2="34" stroke="#0f172a" strokeWidth="1.1" />
        </g>
      </g>
    );
  }

  if (kind === 'upper_bainite') {
    const sheaves = [
      { ox: 6, oy: 10, ang: 24, len: 34 },
      { ox: 34, oy: 6, ang: 118, len: 30 },
      { ox: 12, oy: 42, ang: -22, len: 38 },
      { ox: 42, oy: 36, ang: -64, len: 28 },
    ];
    return (
      <g>
        <defs>
          <clipPath id={clipId}>
            <rect x="0" y="0" width="64" height="64" rx="5" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          <rect x="0" y="0" width="64" height="64" fill="#c7d6e2" />
          {sheaves.map((s, si) => (
            <g key={si} transform={`translate(${s.ox}, ${s.oy}) rotate(${s.ang})`}>
              {/* Feathery parallel lath bundle */}
              {[-6, -3, 0, 3, 6].map((dy, li) => {
                const subLen = s.len - Math.abs(dy) * 1.4;
                return (
                  <g key={li}>
                    <path
                      d={`M 0 ${dy} Q ${subLen * 0.5} ${dy - 1.1}, ${subLen} ${dy * 0.7}`}
                      fill="none"
                      stroke={li % 2 === 0 ? '#1e293b' : '#334155'}
                      strokeWidth={li === 2 ? '2.0' : '1.45'}
                      strokeLinecap="round"
                    />
                    {/* Fine feather barbs */}
                    <line
                      x1={subLen * 0.35}
                      y1={dy}
                      x2={subLen * 0.55}
                      y2={dy + (dy >= 0 ? 2.6 : -2.6)}
                      stroke="#0f172a"
                      strokeWidth="0.9"
                    />
                    <line
                      x1={subLen * 0.65}
                      y1={dy * 0.85}
                      x2={subLen * 0.84}
                      y2={dy * 0.85 + (dy >= 0 ? 2.4 : -2.4)}
                      stroke="#0f172a"
                      strokeWidth="0.9"
                    />
                  </g>
                );
              })}
            </g>
          ))}
        </g>
      </g>
    );
  }

  // lower_bainite: fine crisscrossing acicular needle plates
  const needles: [number, number, number, number, number][] = [
    [4, 14, 28, 4, 1.5],
    [10, 4, 34, 24, 1.4],
    [26, 2, 54, 18, 1.5],
    [40, 4, 62, 26, 1.3],
    [60, 8, 32, 34, 1.5],
    [2, 32, 30, 18, 1.35],
    [6, 48, 38, 28, 1.5],
    [18, 22, 46, 52, 1.4],
    [4, 58, 26, 36, 1.3],
    [32, 38, 60, 22, 1.45],
    [22, 62, 52, 40, 1.5],
    [44, 30, 62, 58, 1.4],
    [12, 36, 32, 62, 1.35],
    [36, 58, 60, 44, 1.4],
    [16, 10, 8, 36, 1.2],
    [48, 8, 38, 32, 1.2],
    [54, 32, 46, 62, 1.25],
    [28, 12, 44, 2, 1.15],
  ];
  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <rect x="0" y="0" width="64" height="64" rx="5" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="64" height="64" fill="#bdcddb" />
        {needles.map(([x1, y1, x2, y2, w], idx) => (
          <g key={idx}>
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={idx % 2 === 0 ? '#0f172a' : '#1e293b'}
              strokeWidth={w}
              strokeLinecap="round"
            />
            {/* Tiny intra-lath carbide flecks */}
            <circle
              cx={(x1 + x2) / 2}
              cy={(y1 + y2) / 2}
              r="0.85"
              fill="#020617"
            />
          </g>
        ))}
      </g>
    </g>
  );
}

export function TttDiagramChart({
  spec,
  outcome,
  onSelectHoldTemp,
}: TttDiagramChartProps) {
  const { lang, t } = useLanguage();
  const [hoveredCard, setHoveredCard] = useState<MicrostructureCardKey | null>(null);

  // Desktop unified SVG geometry (plot + leader lines + 4 microstructure cards)
  const desktopWidth = 980;
  const mobileWidth = 755;
  const height = 475;
  const padLeft = 58;
  const padTop = 28;
  const padBottom = 68;
  const plotW = 626;
  const plotH = height - padTop - padBottom;
  const plotRight = padLeft + plotW;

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
  }, []);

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

  // Build C-curve zone polygons (Unstable Austenite | Transformation Band | Pearlite+Bainite)
  const zoneGeometry = useMemo(() => {
    const startPts: [number, number][] = spec.startCurve.map(([tSec, temp]) => [
      mapX(tSec),
      mapY(temp),
    ]);
    const finishPts: [number, number][] = spec.finishCurve.map(([tSec, temp]) => [
      mapX(tSec),
      mapY(temp),
    ]);

    const startSpline = buildSmoothSpline(startPts);
    const finishSpline = buildSmoothSpline(finishPts);
    const finishReversedSpline = buildSmoothSpline([...finishPts].reverse());

    const yAc1 = mapY(spec.ac1);
    const yMs = mapY(spec.ms);
    const yMf = mapY(Math.max(0, spec.mf));
    const yNose = mapY(spec.noseTempC);

    const firstStart = startPts[0] ?? [plotRight, yAc1];
    const lastStart = startPts[startPts.length - 1] ?? [plotRight, yMs];
    const firstFinish = finishPts[0] ?? [plotRight, yAc1];
    const lastFinish = finishPts[finishPts.length - 1] ?? [plotRight, yMs];

    // 1) Unstable Austenite: left of startCurve between Ac1 and Ms
    const unstableAustenitePath = [
      `M ${padLeft} ${yAc1.toFixed(1)}`,
      `L ${firstStart[0].toFixed(1)} ${yAc1.toFixed(1)}`,
      startSpline.replace(/^M/, 'L'),
      `L ${lastStart[0].toFixed(1)} ${yMs.toFixed(1)}`,
      `L ${padLeft} ${yMs.toFixed(1)}`,
      'Z',
    ].join(' ');

    // 2) C-curve Transformation Band: between startCurve and finishCurve
    const transformBandPath = [
      `M ${firstStart[0].toFixed(1)} ${yAc1.toFixed(1)}`,
      startSpline.replace(/^M/, 'L'),
      `L ${lastStart[0].toFixed(1)} ${yMs.toFixed(1)}`,
      `L ${lastFinish[0].toFixed(1)} ${yMs.toFixed(1)}`,
      finishReversedSpline.replace(/^M/, 'L'),
      `L ${firstFinish[0].toFixed(1)} ${yAc1.toFixed(1)}`,
      'Z',
    ].join(' ');

    // 3) Post-Transformation Zone (Pearlite + Bainite): right of finishCurve between Ac1 and Ms
    const postTransformPath = [
      `M ${firstFinish[0].toFixed(1)} ${yAc1.toFixed(1)}`,
      `L ${plotRight} ${yAc1.toFixed(1)}`,
      `L ${plotRight} ${yMs.toFixed(1)}`,
      `L ${lastFinish[0].toFixed(1)} ${yMs.toFixed(1)}`,
      finishReversedSpline.replace(/^M/, 'L'),
      'Z',
    ].join(' ');

    // Compute approximate horizontal x for labels inside post-transformation zone
    const maxFinishX = Math.max(...finishPts.map((p) => p[0]));
    const rightZoneCenterX = Math.min(
      plotRight - 72,
      Math.max(padLeft + plotW * 0.68, (maxFinishX + plotRight) / 2)
    );

    // Nose x-position on start curve for unstable austenite label
    const minStartX = Math.min(...startPts.map((p) => p[0]));

    return {
      startSpline,
      finishSpline,
      unstableAustenitePath,
      transformBandPath,
      postTransformPath,
      yAc1,
      yMs,
      yMf,
      yNose,
      rightZoneCenterX,
      minStartX,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec]);

  // Isothermal Holding Thermal Path + Glowing Transformation Segments
  const cycleOverlay = useMemo(() => {
    const tAus = spec.austenitizeTempC;
    const tHold = outcome.holdTempC;
    const holdSec = outcome.holdTimeSec;
    const isDirectQuench = tHold <= 30;

    const xDropStart = mapX(1);
    const xHoldStart = mapX(1.18);
    const xHoldEnd = mapX(holdSec);
    const finalQuenchTime = Math.min(
      1000000,
      Math.max(holdSec * 1.45, holdSec + 1.4)
    );
    const xRoomEnd = isDirectQuench ? mapX(2.4) : mapX(finalQuenchTime);

    const yAus = mapY(tAus);
    const yHold = mapY(tHold);
    const yRoom = mapY(22);

    const fullPath = isDirectQuench
      ? `M ${xDropStart.toFixed(1)} ${yAus.toFixed(1)} L ${xRoomEnd.toFixed(1)} ${yRoom.toFixed(1)}`
      : `M ${xDropStart.toFixed(1)} ${yAus.toFixed(1)} L ${xHoldStart.toFixed(1)} ${yHold.toFixed(1)} L ${xHoldEnd.toFixed(1)} ${yHold.toFixed(1)} L ${xRoomEnd.toFixed(1)} ${yRoom.toFixed(1)}`;

    // Glowing isothermal segment inside [tStart, tFinish]
    let isoGlow: { x1: number; x2: number; y: number; color: string } | null = null;
    if (
      !isDirectQuench &&
      outcome.tStartAtHold !== null &&
      outcome.tFinishAtHold !== null &&
      holdSec > outcome.tStartAtHold &&
      tHold < spec.ac1 &&
      tHold > spec.ms
    ) {
      const segStart = Math.max(1.18, outcome.tStartAtHold);
      const segEnd = Math.min(holdSec, outcome.tFinishAtHold);
      if (segEnd > segStart) {
        isoGlow = {
          x1: mapX(segStart),
          x2: mapX(segEnd),
          y: yHold,
          color: tHold > spec.noseTempC ? '#38bdf8' : '#34d399',
        };
      }
    }

    // Glowing martensite segment during final quench when remaining austenite transforms
    let martGlow: { x1: number; y1: number; x2: number; y2: number } | null = null;
    if (outcome.phases.martensite > 0) {
      const topT = isDirectQuench ? tAus : tHold;
      const topX = isDirectQuench ? xDropStart : xHoldEnd;
      const botT = 22;
      const botX = xRoomEnd;
      const segTopT = Math.min(topT, spec.ms);
      const segBotT = Math.max(botT, Math.max(22, spec.mf));
      if (segTopT > segBotT && topT > botT) {
        const f1 = (topT - segTopT) / (topT - botT);
        const f2 = (topT - segBotT) / (topT - botT);
        martGlow = {
          x1: topX + f1 * (botX - topX),
          y1: mapY(segTopT),
          x2: topX + f2 * (botX - topX),
          y2: mapY(segBotT),
        };
      }
    }

    // Badge anchor along the horizontal hold
    const pillX = isDirectQuench
      ? Math.max(padLeft + 74, xRoomEnd + 46)
      : Math.min(
          plotRight - 82,
          Math.max(padLeft + 82, (xHoldStart + xHoldEnd) / 2)
        );
    const pillY = isDirectQuench
      ? mapY(Math.min(tAus - 120, spec.ms + 110))
      : Math.max(padTop + 20, yHold - 16);

    return {
      fullPath,
      isoGlow,
      martGlow,
      xHoldEnd,
      yHold,
      xRoomEnd,
      yRoom,
      isDirectQuench,
      pillX,
      pillY,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec, outcome]);

  // Desktop 4 stacked microstructure card coordinates inside SVG
  const desktopCardX = 768;
  const desktopCardW = 200;
  const desktopCardH = 88;
  const desktopCardYs = [32, 130, 228, 326];

  const activeHighlightKey = hoveredCard ?? outcome.isothermalProductKey;

  const renderPlotInterior = (uid: string) => {
    const showAc3Separate = Math.abs(spec.ac3 - spec.ac1) >= 22;
    const pillText = cycleOverlay.isDirectQuench
      ? `${spec.austenitizeTempC}°C → 22°C`
      : `${outcome.holdTempC}°C × ${formatHoldDuration(outcome.holdTimeSec, lang)}`;

    return (
      <>
        <defs>
          <filter id={`tttGlow-${uid}`} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.4" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <clipPath id={`tttPlotClip-${uid}`}>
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

        {/* Color-Coded Metallurgical Zones (clipped to plot) */}
        <g clipPath={`url(#tttPlotClip-${uid})`}>
          {/* 1. Stable Austenite (above Ac1) */}
          <rect
            x={padLeft}
            y={padTop}
            width={plotW}
            height={Math.max(0, zoneGeometry.yAc1 - padTop)}
            fill="#10b981"
            fillOpacity="0.22"
          />

          {/* 2. Unstable Austenite (left of C-curve, between Ac1 and Ms) */}
          <path
            d={zoneGeometry.unstableAustenitePath}
            fill="#14b8a6"
            fillOpacity="0.18"
          />

          {/* 3. C-Curve Transformation Band (silver-slate) */}
          <path
            d={zoneGeometry.transformBandPath}
            fill="#cbd5e1"
            fillOpacity="0.22"
          />

          {/* 4. Post-Transformation Zone: Pearlite (above nose) & Bainite (below nose) */}
          <path
            d={zoneGeometry.postTransformPath}
            fill="#0ea5e9"
            fillOpacity="0.22"
          />

          {/* 5. Martensite + Austenite band (Ms to Mf) */}
          <rect
            x={padLeft}
            y={zoneGeometry.yMs}
            width={plotW}
            height={Math.max(0, zoneGeometry.yMf - zoneGeometry.yMs)}
            fill="#8b5cf6"
            fillOpacity="0.25"
          />

          {/* 6. Martensite band (below Mf when Mf > 0) */}
          {spec.mf > 0 && (
            <rect
              x={padLeft}
              y={zoneGeometry.yMf}
              width={plotW}
              height={Math.max(0, padTop + plotH - zoneGeometry.yMf)}
              fill="#6d28d9"
              fillOpacity="0.30"
            />
          )}

          {/* Hover / Active Microstructure Horizontal Highlight Band */}
          {hoveredCard && (() => {
            const anchorT = spec.microstructureAnchors[hoveredCard];
            const bandTopY = mapY(Math.min(spec.ac1 - 5, anchorT + 36));
            const bandBotY = mapY(Math.max(spec.ms + 5, anchorT - 36));
            return (
              <rect
                x={padLeft}
                y={bandTopY}
                width={plotW}
                height={Math.max(8, bandBotY - bandTopY)}
                fill={CARD_ACCENT[hoveredCard].bandFill}
                stroke={CARD_ACCENT[hoveredCard].stroke}
                strokeOpacity="0.55"
                strokeWidth="1"
              />
            );
          })()}

          {/* Minor Logarithmic Vertical Gridlines */}
          {minorGridXs.map((x, idx) => (
            <line
              key={`min-${idx}`}
              x1={x}
              y1={padTop}
              x2={x}
              y2={padTop + plotH}
              stroke="#e2e8f0"
              strokeOpacity="0.06"
              strokeWidth="0.7"
            />
          ))}

          {/* Major Logarithmic Vertical Gridlines */}
          {logDecades.map((dec) => {
            const x = padLeft + (dec / 6) * plotW;
            return (
              <line
                key={`maj-${dec}`}
                x1={x}
                y1={padTop}
                x2={x}
                y2={padTop + plotH}
                stroke="#bae6fd"
                strokeOpacity="0.18"
                strokeWidth="0.95"
              />
            );
          })}

          {/* Horizontal Temperature Gridlines */}
          {yTicks.map((tick) => {
            const y = mapY(tick);
            return (
              <line
                key={`hy-${tick}`}
                x1={padLeft}
                y1={y}
                x2={plotRight}
                y2={y}
                stroke="#bae6fd"
                strokeOpacity="0.14"
                strokeWidth="0.85"
              />
            );
          })}

          {/* Time Landmark Vertical Guides */}
          {timeLandmarks.map((lm) => {
            const x = mapX(lm.sec);
            return (
              <line
                key={`lm-v-${lm.sec}`}
                x1={x}
                y1={padTop}
                x2={x}
                y2={padTop + plotH}
                stroke="#f97316"
                strokeOpacity="0.16"
                strokeDasharray="2 5"
                strokeWidth="0.85"
              />
            );
          })}

          {/* Horizontal Dashed Pearlite / Bainite Divider at Nose Temp */}
          <line
            x1={padLeft}
            y1={zoneGeometry.yNose}
            x2={plotRight}
            y2={zoneGeometry.yNose}
            stroke="#7dd3fc"
            strokeWidth="1.25"
            strokeDasharray="6 4"
            strokeOpacity="0.85"
          />

          {/* Critical Lines: Ac3 (if separate), Ac1, Ms, Mf */}
          {showAc3Separate && (
            <line
              x1={padLeft}
              y1={mapY(spec.ac3)}
              x2={plotRight}
              y2={mapY(spec.ac3)}
              stroke="#fb7185"
              strokeWidth="1.2"
              strokeDasharray="5 4"
              strokeOpacity="0.85"
            />
          )}
          <line
            x1={padLeft}
            y1={zoneGeometry.yAc1}
            x2={plotRight}
            y2={zoneGeometry.yAc1}
            stroke="#fbbf24"
            strokeWidth="1.5"
            strokeDasharray="6 4"
            strokeOpacity="0.92"
          />
          <line
            x1={padLeft}
            y1={zoneGeometry.yMs}
            x2={plotRight}
            y2={zoneGeometry.yMs}
            stroke="#c084fc"
            strokeWidth="1.45"
            strokeOpacity="0.92"
          />
          {spec.mf > 0 && (
            <line
              x1={padLeft}
              y1={zoneGeometry.yMf}
              x2={plotRight}
              y2={zoneGeometry.yMf}
              stroke="#a855f7"
              strokeWidth="1.25"
              strokeDasharray="4 4"
              strokeOpacity="0.85"
            />
          )}

          {/* Crisp Bright C-Curves (Start & Finish) */}
          <path
            d={zoneGeometry.startSpline}
            fill="none"
            stroke="#f8fafc"
            strokeWidth="2.2"
            strokeOpacity="0.95"
          />
          <path
            d={zoneGeometry.finishSpline}
            fill="none"
            stroke="#cbd5e1"
            strokeWidth="2.0"
            strokeOpacity="0.9"
          />

          {/* Zone Labels inside Plot */}
          <text
            x={padLeft + plotW * 0.5}
            y={Math.max(padTop + 16, (padTop + zoneGeometry.yAc1) / 2 + 4)}
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="700"
            letterSpacing="0.06em"
            fontFamily="Inter, sans-serif"
            fill="#a7f3d0"
            style={{ textShadow: '0 1px 6px rgba(6,19,34,0.95)' }}
          >
            {t.simulator.tttZones.stableAustenite}
          </text>

          {/* Unstable Austenite label on left when space permits */}
          {zoneGeometry.minStartX - padLeft > 72 && (
            <text
              x={padLeft + (zoneGeometry.minStartX - padLeft) * 0.48}
              y={zoneGeometry.yNose + 4}
              textAnchor="middle"
              fontSize="9"
              fontWeight="700"
              letterSpacing="0.04em"
              fontFamily="Inter, sans-serif"
              fill="#99f6e4"
              style={{ textShadow: '0 1px 6px rgba(6,19,34,0.95)' }}
            >
              {t.simulator.tttZones.unstableAustenite}
            </text>
          )}

          {/* Pearlite & Bainite & Ferrite+Cementite labels right of C-curve */}
          <text
            x={zoneGeometry.rightZoneCenterX}
            y={(zoneGeometry.yAc1 + zoneGeometry.yNose) / 2 - 4}
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            letterSpacing="0.04em"
            fontFamily="Inter, sans-serif"
            fill="#e0f2fe"
            style={{ textShadow: '0 1px 6px rgba(6,19,34,0.95)' }}
          >
            {t.simulator.tttZones.pearlite}
          </text>
          <text
            x={zoneGeometry.rightZoneCenterX}
            y={(zoneGeometry.yAc1 + zoneGeometry.yNose) / 2 + 12}
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="600"
            letterSpacing="0.05em"
            fontFamily="JetBrains Mono, monospace"
            fill="#7dd3fc"
            opacity="0.88"
          >
            {t.simulator.tttZones.ferriteCementite}
          </text>

          <text
            x={zoneGeometry.rightZoneCenterX}
            y={(zoneGeometry.yNose + zoneGeometry.yMs) / 2 - 4}
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            letterSpacing="0.04em"
            fontFamily="Inter, sans-serif"
            fill="#a7f3d0"
            style={{ textShadow: '0 1px 6px rgba(6,19,34,0.95)' }}
          >
            {t.simulator.tttZones.bainite}
          </text>
          <text
            x={zoneGeometry.rightZoneCenterX}
            y={(zoneGeometry.yNose + zoneGeometry.yMs) / 2 + 12}
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="600"
            letterSpacing="0.05em"
            fontFamily="JetBrains Mono, monospace"
            fill="#6ee7b7"
            opacity="0.88"
          >
            {t.simulator.tttZones.ferriteCementite}
          </text>

          {/* Martensite Zone Labels */}
          <text
            x={padLeft + plotW * 0.5}
            y={
              spec.mf > 0
                ? (zoneGeometry.yMs + zoneGeometry.yMf) / 2 + 3.5
                : (zoneGeometry.yMs + padTop + plotH) / 2 + 3.5
            }
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="700"
            letterSpacing="0.05em"
            fontFamily="Inter, sans-serif"
            fill="#e9d5ff"
            style={{ textShadow: '0 1px 6px rgba(6,19,34,0.95)' }}
          >
            {t.simulator.tttZones.martensiteAustenite}
          </text>
          {spec.mf > 35 && (
            <text
              x={padLeft + plotW * 0.5}
              y={(zoneGeometry.yMf + padTop + plotH) / 2 + 3.5}
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="700"
              letterSpacing="0.06em"
              fontFamily="Inter, sans-serif"
              fill="#f3e8ff"
              style={{ textShadow: '0 1px 6px rgba(6,19,34,0.95)' }}
            >
              {t.simulator.tttZones.martensite}
            </text>
          )}

          {/* Active Isothermal Thermal Cycle Path */}
          <path
            d={cycleOverlay.fullPath}
            fill="none"
            stroke="#f8fafc"
            strokeWidth="2.2"
            strokeDasharray="6 4"
            strokeOpacity="0.95"
          />

          {/* Glowing Isothermal Transformation Segment */}
          {cycleOverlay.isoGlow && (
            <line
              x1={cycleOverlay.isoGlow.x1}
              y1={cycleOverlay.isoGlow.y}
              x2={cycleOverlay.isoGlow.x2}
              y2={cycleOverlay.isoGlow.y}
              stroke={cycleOverlay.isoGlow.color}
              strokeWidth="5"
              strokeLinecap="round"
              filter={`url(#tttGlow-${uid})`}
            />
          )}

          {/* Glowing Martensite Segment on Final Quench */}
          {cycleOverlay.martGlow && (
            <line
              x1={cycleOverlay.martGlow.x1}
              y1={cycleOverlay.martGlow.y1}
              x2={cycleOverlay.martGlow.x2}
              y2={cycleOverlay.martGlow.y2}
              stroke="#fb923c"
              strokeWidth="4.6"
              strokeLinecap="round"
              filter={`url(#tttGlow-${uid})`}
            />
          )}

          {/* Hold End Marker Dot */}
          {!cycleOverlay.isDirectQuench && (
            <circle
              cx={cycleOverlay.xHoldEnd}
              cy={cycleOverlay.yHold}
              r="4.2"
              fill="#f97316"
              stroke="#ffffff"
              strokeWidth="1.5"
            />
          )}

          {/* Cycle Parameter Pill inside Plot */}
          <g>
            <rect
              x={cycleOverlay.pillX - 64}
              y={cycleOverlay.pillY - 11}
              width="128"
              height="18"
              rx="4.5"
              fill="#061322"
              fillOpacity="0.94"
              stroke="#f97316"
              strokeWidth="1.2"
            />
            <text
              x={cycleOverlay.pillX}
              y={cycleOverlay.pillY + 1.5}
              textAnchor="middle"
              fontSize="9.8"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
              fill="#fdba74"
            >
              {pillText}
            </text>
          </g>
        </g>

        {/* Left Y-Axis Labels */}
        {yTicks.map((tick) => {
          const y = mapY(tick);
          return (
            <text
              key={`yl-${tick}`}
              x={padLeft - 8}
              y={y + 3.5}
              textAnchor="end"
              fontSize="10.5"
              fontFamily="JetBrains Mono, monospace"
              fill="#bae6fd"
            >
              {tick}
            </text>
          );
        })}

        {/* Bottom Log X-Axis Decade Labels */}
        {logDecades.map((dec) => {
          const x = padLeft + (dec / 6) * plotW;
          return (
            <text
              key={`xl-${dec}`}
              x={x}
              y={padTop + plotH + 17}
              textAnchor="middle"
              fontSize="10.5"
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
                  <tspan dy="-4" fontSize="7.8">
                    {dec}
                  </tspan>
                </>
              )}
            </text>
          );
        })}

        {/* Quick-Read Bottom Time Landmarks */}
        {timeLandmarks.map((lm) => {
          const x = mapX(lm.sec);
          return (
            <g key={`lm-b-${lm.sec}`}>
              <line
                x1={x}
                y1={padTop + plotH}
                x2={x}
                y2={padTop + plotH + 5}
                stroke="#f97316"
                strokeWidth="1.4"
              />
              <text
                x={x}
                y={padTop + plotH + 34}
                textAnchor="middle"
                fontSize="9.3"
                fontWeight="600"
                fontFamily="Inter, sans-serif"
                fill="#fdba74"
              >
                {lm.label}
              </text>
            </g>
          );
        })}

        {/* Critical Temp Right Edge Labels (placed neatly right of plotRight) */}
        <text
          x={plotRight + 5}
          y={zoneGeometry.yAc1 + 3.5}
          fontSize="9.5"
          fontWeight="700"
          fontFamily="JetBrains Mono, monospace"
          fill="#fbbf24"
        >
          Ac1 {spec.ac1}°
        </text>
        <text
          x={plotRight + 5}
          y={zoneGeometry.yMs + 3.5}
          fontSize="9.5"
          fontWeight="700"
          fontFamily="JetBrains Mono, monospace"
          fill="#c084fc"
        >
          Ms {spec.ms}°
        </text>
        {spec.mf > 0 ? (
          <text
            x={plotRight + 5}
            y={zoneGeometry.yMf + 3.5}
            fontSize="9"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
            fill="#a855f7"
          >
            Mf {spec.mf}°
          </text>
        ) : (
          <text
            x={plotRight + 5}
            y={padTop + plotH - 2}
            fontSize="8.8"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
            fill="#a855f7"
          >
            Mf {spec.mf}°
          </text>
        )}

        {/* Axis Titles */}
        <text
          x={15}
          y={padTop + plotH / 2}
          textAnchor="middle"
          fontSize="11"
          fontWeight="600"
          fontFamily="Inter, sans-serif"
          fill="#93c5fd"
          transform={`rotate(-90 15 ${padTop + plotH / 2})`}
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
      </>
    );
  };

  return (
    <div className="overflow-hidden rounded-xl border border-sky-900/70 bg-gradient-to-b from-[#061322] to-[#0a1d33] p-3 shadow-[0_0_32px_rgba(6,19,34,0.45)] sm:p-4">
      {/* Compact Legend Strip */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-sky-900/60 pb-2 text-[11px] text-sky-200/80">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-medium text-sky-100">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-emerald-500/50 ring-1 ring-emerald-400" />
            Austenite
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-200">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-slate-300/40 ring-1 ring-slate-200" />
            {t.simulator.tttZones.startCurve} → {t.simulator.tttZones.finishCurve}
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-sky-200">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-sky-500/45 ring-1 ring-sky-400" />
            Pearlite / Bainite
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-violet-200">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-violet-500/50 ring-1 ring-violet-400" />
            Martensite
          </span>
        </div>
        <span className="font-mono text-[10px] text-orange-300">
          T<sub>nose</sub> ≈ {spec.noseTempC} °C
        </span>
      </div>

      {/* DESKTOP VIEW (md+): Unified SVG with exact leader lines to 4 SVG microstructure cards */}
      <div className="hidden md:block">
        <svg
          viewBox={`0 0 ${desktopWidth} ${height}`}
          className="h-auto w-full select-none"
          role="img"
          aria-label={`TTT Diagram — ${spec.displayLabel}`}
        >
          {renderPlotInterior('desk')}

          {/* Section Heading above Right Microstructure Column */}
          <text
            x={desktopCardX + desktopCardW / 2}
            y={20}
            textAnchor="middle"
            fontSize="9.8"
            fontWeight="700"
            letterSpacing="0.04em"
            fontFamily="Inter, sans-serif"
            fill="#93c5fd"
          >
            {t.simulator.tttMicrostructuresTitle.toUpperCase()}
          </text>

          {/* Leader Lines + 4 Pure-SVG Microstructure Cards */}
          {MICROSTRUCTURE_ORDER.map((key, idx) => {
            const anchorTemp = spec.microstructureAnchors[key];
            const anchorY = mapY(anchorTemp);
            const cardY = desktopCardYs[idx];
            const cardCenterY = cardY + desktopCardH / 2;
            const isHovered = hoveredCard === key;
            const isActive = activeHighlightKey === key;
            const accent = CARD_ACCENT[key];
            const copy = t.simulator.tttMicrostructures[key];
            const shortTitle = copy.title.split(' (')[0];
            const elbowX = plotRight + 56;

            return (
              <g key={key}>
                {/* Leader Line from exact temperature on plot right edge to Card left edge */}
                <path
                  d={`M ${plotRight} ${anchorY.toFixed(1)} L ${elbowX} ${anchorY.toFixed(1)} L ${desktopCardX - 6} ${cardCenterY.toFixed(1)} L ${desktopCardX} ${cardCenterY.toFixed(1)}`}
                  fill="none"
                  stroke={isHovered || isActive ? accent.stroke : '#64748b'}
                  strokeWidth={isHovered ? '2.2' : isActive ? '1.6' : '1.05'}
                  strokeDasharray={isHovered || isActive ? undefined : '3 3'}
                  strokeOpacity={isHovered ? 1 : isActive ? 0.9 : 0.65}
                />
                <circle
                  cx={plotRight}
                  cy={anchorY}
                  r={isHovered ? '4.2' : isActive ? '3.3' : '2.6'}
                  fill={isHovered || isActive ? accent.stroke : '#94a3b8'}
                  stroke="#061322"
                  strokeWidth="1"
                />

                {/* Interactive Microstructure Card Box */}
                <g
                  transform={`translate(${desktopCardX}, ${cardY})`}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredCard(key)}
                  onMouseLeave={() => setHoveredCard(null)}
                  onClick={() => onSelectHoldTemp?.(anchorTemp)}
                >
                  <rect
                    x="0"
                    y="0"
                    width={desktopCardW}
                    height={desktopCardH}
                    rx="8"
                    fill={isHovered ? '#0f2744' : '#091a30'}
                    stroke={isHovered ? accent.stroke : isActive ? accent.stroke : '#1e3a5f'}
                    strokeWidth={isHovered ? '1.8' : isActive ? '1.4' : '1'}
                  />
                  {/* Pure-SVG Microstructure Thumbnail (64x64) */}
                  <g transform="translate(10, 12)">
                    <MicrostructureArtwork kind={key} uid={`desk-${idx}`} />
                    <rect
                      x="0"
                      y="0"
                      width="64"
                      height="64"
                      rx="5"
                      fill="none"
                      stroke={isHovered ? accent.stroke : '#475569'}
                      strokeWidth="1.2"
                    />
                  </g>

                  {/* Card Text Info */}
                  <text
                    x="84"
                    y="27"
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="Inter, sans-serif"
                    fill={isHovered || isActive ? '#ffffff' : '#e2e8f0'}
                  >
                    {shortTitle}
                  </text>
                  <text
                    x="84"
                    y="43"
                    fontSize="9.8"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                    fill={accent.badgeText}
                  >
                    ~{anchorTemp} °C
                  </text>
                  <foreignObject x="84" y="48" width="110" height="36">
                    <div className="font-sans text-[8.8px] leading-tight text-slate-300/90">
                      {copy.desc}
                    </div>
                  </foreignObject>
                </g>
              </g>
            );
          })}
        </svg>
      </div>

      {/* MOBILE VIEW (< md): Full-width TTT SVG + 2×2 Microstructure Cards Grid below */}
      <div className="md:hidden">
        <svg
          viewBox={`0 0 ${mobileWidth} ${height}`}
          className="h-auto w-full select-none"
          role="img"
          aria-label={`TTT Diagram — ${spec.displayLabel}`}
        >
          {renderPlotInterior('mob')}
        </svg>

        <div className="mt-3 border-t border-sky-900/60 pt-3">
          <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-sky-300">
            {t.simulator.tttMicrostructuresTitle}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {MICROSTRUCTURE_ORDER.map((key, idx) => {
              const anchorTemp = spec.microstructureAnchors[key];
              const isHovered = hoveredCard === key;
              const isActive = activeHighlightKey === key;
              const accent = CARD_ACCENT[key];
              const copy = t.simulator.tttMicrostructures[key];
              const shortTitle = copy.title.split(' (')[0];

              return (
                <button
                  key={key}
                  type="button"
                  onMouseEnter={() => setHoveredCard(key)}
                  onMouseLeave={() => setHoveredCard(null)}
                  onClick={() => onSelectHoldTemp?.(anchorTemp)}
                  className={`flex items-start gap-2 rounded-lg border p-2 text-left transition-colors ${
                    isHovered || isActive
                      ? 'border-sky-400/80 bg-[#0f2744]'
                      : 'border-sky-900/80 bg-[#091a30]'
                  }`}
                >
                  <svg
                    viewBox="0 0 64 64"
                    className="h-11 w-11 shrink-0 rounded border border-slate-600/80"
                    aria-hidden="true"
                  >
                    <MicrostructureArtwork kind={key} uid={`mob-${idx}`} />
                  </svg>
                  <div className="min-w-0">
                    <div className="truncate text-[11px] font-bold text-slate-100">
                      {shortTitle}
                    </div>
                    <div
                      className="font-mono text-[10px] font-bold"
                      style={{ color: accent.badgeText }}
                    >
                      ~{anchorTemp} °C
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[9.5px] leading-snug text-slate-300/85">
                      {copy.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
