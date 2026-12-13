import { AlertTriangle, Info } from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import {
  convertHardness,
  HARDNESS_BOUNDS,
  type HardnessField,
} from '../../utils/hardnessConverter';

interface FieldStrings {
  hrc: string;
  hb: string;
  hv: string;
  rm: string;
}

const PRESETS: { label: string; field: HardnessField; value: number }[] = [
  { label: '200 HB', field: 'hb', value: 200 },
  { label: '30 HRC', field: 'hrc', value: 30 },
  { label: '45 HRC', field: 'hrc', value: 45 },
  { label: '55 HRC', field: 'hrc', value: 55 },
  { label: '60 HRC', field: 'hrc', value: 60 },
];

function computeStrings(source: HardnessField, value: number): {
  values: FieldStrings;
  outOfRange: boolean;
} {
  const res = convertHardness(source, value);
  return {
    outOfRange: res.outOfRange,
    values: {
      hrc: source === 'hrc' ? String(value) : res.hrc !== null ? String(res.hrc) : '',
      hb: source === 'hb' ? String(value) : res.hb !== null ? String(res.hb) : '',
      hv: source === 'hv' ? String(value) : res.hv !== null ? String(res.hv) : '',
      rm: source === 'rm' ? String(value) : res.rm !== null ? String(res.rm) : '',
    },
  };
}

export function HardnessConverterTab() {
  const { t } = useLanguage();
  const initial = computeStrings('hrc', 60);

  const [activeField, setActiveField] = useState<HardnessField>('hrc');
  const [fields, setFields] = useState<FieldStrings>(initial.values);
  const [outOfRange, setOutOfRange] = useState<boolean>(initial.outOfRange);

  const handleFieldChange = (field: HardnessField, raw: string) => {
    setActiveField(field);
    if (raw.trim() === '') {
      setFields({ hrc: '', hb: '', hv: '', rm: '' });
      setOutOfRange(false);
      return;
    }

    const parsed = Number(raw);
    if (Number.isNaN(parsed)) {
      setFields((prev) => ({ ...prev, [field]: raw }));
      return;
    }

    const res = convertHardness(field, parsed);
    setOutOfRange(res.outOfRange);
    setFields({
      hrc: field === 'hrc' ? raw : res.hrc !== null ? String(res.hrc) : '',
      hb: field === 'hb' ? raw : res.hb !== null ? String(res.hb) : '',
      hv: field === 'hv' ? raw : res.hv !== null ? String(res.hv) : '',
      rm: field === 'rm' ? raw : res.rm !== null ? String(res.rm) : '',
    });
  };

  const applyPreset = (field: HardnessField, value: number) => {
    setActiveField(field);
    const next = computeStrings(field, value);
    setFields(next.values);
    setOutOfRange(next.outOfRange);
  };

  const inputDefs: {
    key: HardnessField;
    label: string;
    unit: string;
    step: string;
    rangeText: string;
  }[] = [
    {
      key: 'hrc',
      label: t.tools.hardness.hrcLabel,
      unit: 'HRC',
      step: '0.5',
      rangeText: `${HARDNESS_BOUNDS.hrc.min}–${HARDNESS_BOUNDS.hrc.max}`,
    },
    {
      key: 'hb',
      label: t.tools.hardness.hbLabel,
      unit: 'HB',
      step: '1',
      rangeText: `${HARDNESS_BOUNDS.hb.min}–${HARDNESS_BOUNDS.hb.max}`,
    },
    {
      key: 'hv',
      label: t.tools.hardness.hvLabel,
      unit: 'HV',
      step: '1',
      rangeText: `${HARDNESS_BOUNDS.hv.min}–${HARDNESS_BOUNDS.hv.max}`,
    },
    {
      key: 'rm',
      label: t.tools.hardness.rmLabel,
      unit: 'MPa',
      step: '5',
      rangeText: `${HARDNESS_BOUNDS.rm.min}–${HARDNESS_BOUNDS.rm.max}`,
    },
  ];

  const activeBounds = HARDNESS_BOUNDS[activeField];

  return (
    <div className="space-y-4">
      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
        {t.tools.hardness.subtitle}
      </p>

      {/* Quick Presets */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {t.tools.hardness.presetsLabel}
        </span>
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => applyPreset(preset.field, preset.value)}
            className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-medium text-slate-700 transition-colors hover:border-orange-500/60 hover:bg-orange-500/10 hover:text-orange-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-orange-500/60 dark:hover:text-orange-400"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* 4 Interactive Scale Inputs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {inputDefs.map((item) => {
          const isSource = activeField === item.key;
          const val = fields[item.key];
          const unavailable = !isSource && val === '' && fields[activeField] !== '' && !outOfRange;

          return (
            <label
              key={item.key}
              className={`block rounded-xl border p-3.5 transition-colors ${
                isSource
                  ? 'border-orange-500/70 bg-orange-500/[0.06] dark:border-orange-500/70 dark:bg-orange-500/[0.08]'
                  : 'border-slate-200/90 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70'
              }`}
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {item.label}
                </span>
                <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500">
                  {item.rangeText}
                </span>
              </div>

              <div className="relative flex items-center">
                <input
                  type="number"
                  inputMode="decimal"
                  step={item.step}
                  value={val}
                  placeholder={unavailable ? t.tools.hardness.scaleUnavailable : '—'}
                  onChange={(e) => handleFieldChange(item.key, e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-14 pl-3 font-mono text-lg font-bold text-slate-950 tabular-nums placeholder:text-xs placeholder:font-normal placeholder:text-slate-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500"
                />
                <span className="pointer-events-none absolute right-3 font-mono text-xs font-semibold text-slate-400 dark:text-slate-500">
                  {item.unit}
                </span>
              </div>
            </label>
          );
        })}
      </div>

      {/* Out of Range Warning */}
      {outOfRange && (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
          <div>
            <span className="font-medium">{t.tools.hardness.outOfRangeWarning}</span>{' '}
            <span className="font-mono font-bold">
              {activeBounds.min}–{activeBounds.max} {activeBounds.unit}
            </span>
          </div>
        </div>
      )}

      {/* ASTM E140 Non-Austenitic Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-lg border border-slate-200/80 bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-400">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-500" />
        <p>{t.tools.hardness.disclaimer}</p>
      </div>
    </div>
  );
}
