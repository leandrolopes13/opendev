import { useState } from 'react';
import type { DailySnapshot } from '../types/radar';
import { formatInt, formatShortDate } from '../utils/format';

interface DailyBarsChartProps {
  history: DailySnapshot[];
}

function buildTicks(maxVal: number): number[] {
  const safeMax = Math.max(4, maxVal);
  const rawStep = safeMax / 4;
  const mag = 10 ** Math.floor(Math.log10(rawStep));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= rawStep) || 10 * mag;
  const top = Math.ceil(safeMax / step) * step;
  const finalTop = top <= maxVal ? top + step : top;
  const ticks: number[] = [];
  for (let v = 0; v <= finalTop; v += step) {
    ticks.push(Math.round(v));
  }
  return ticks;
}

export function DailyBarsChart({ history }: DailyBarsChartProps) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  if (!history.length) {
    return (
      <div className="empty-state">
        <p>Sem histórico recente para exibir.</p>
      </div>
    );
  }

  const width = 620;
  const height = 210;
  const padL = 34;
  const padR = 10;
  const padT = 10;
  const padB = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxFree = Math.max(...history.map((d) => d.freeIssues), 1);
  const yTicks = buildTicks(maxFree);
  const yMax = yTicks[yTicks.length - 1];
  const yScale = (v: number) => padT + plotH - (v / yMax) * plotH;

  const slotW = plotW / history.length;
  const barW = Math.max(8, Math.min(26, slotW - 8));
  const labelIndices = new Set<number>();
  const stepX = Math.max(1, Math.ceil(history.length / 5));
  for (let i = 0; i < history.length; i += stepX) {
    labelIndices.add(i);
  }
  labelIndices.add(history.length - 1);

  const hovered = hoverIndex !== null ? history[hoverIndex] : null;

  return (
    <div className="chart-wrap">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height={height}
        role="img"
        aria-label="Evolução diária de issues livres sem PR aberto nos últimos 14 dias"
        style={{ overflow: 'visible' }}
      >
        {yTicks.map((tick) => {
          const y = yScale(tick);
          return (
            <g key={tick}>
              <line
                x1={padL}
                x2={width - padR}
                y1={y}
                y2={y}
                stroke={tick === 0 ? 'var(--border)' : 'var(--grid)'}
                strokeWidth={tick === 0 ? 1.5 : 1}
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fontSize={12}
                fill="var(--axis-ink)"
              >
                {formatInt(tick)}
              </text>
            </g>
          );
        })}

        {history.map((item, idx) => {
          const x = padL + idx * slotW + (slotW - barW) / 2;
          const barTop = yScale(item.freeIssues);
          const barH = Math.max(2, yScale(0) - barTop);
          const isLatest = idx === history.length - 1;
          const isHovered = hoverIndex === idx;

          return (
            <g
              key={item.date}
              onMouseEnter={() => setHoverIndex(idx)}
              onMouseLeave={() => setHoverIndex(null)}
              style={{ cursor: 'default' }}
            >
              <rect
                x={padL + idx * slotW}
                y={padT}
                width={slotW}
                height={plotH}
                fill="transparent"
              />
              <rect
                x={x}
                y={barTop}
                width={barW}
                height={barH}
                fill={isLatest || isHovered ? 'var(--chart-1)' : 'var(--chart-muted)'}
              />
              {labelIndices.has(idx) && (
                <text
                  x={x + barW / 2}
                  y={height - 6}
                  textAnchor="middle"
                  fontSize={12}
                  fill={isLatest ? 'var(--text)' : 'var(--axis-ink)'}
                  fontWeight={isLatest ? 500 : 400}
                >
                  {formatShortDate(item.date)}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {hovered && hoverIndex !== null && (
        <div
          className="chart-tip"
          style={{
            left: `${Math.min(82, Math.max(8, ((padL + (hoverIndex + 0.5) * slotW) / width) * 100))}%`,
            top: '8px',
            transform: 'translateX(-50%)',
          }}
        >
          <span className="num">
            {formatShortDate(hovered.date)}: <strong>{formatInt(hovered.freeIssues)}</strong> livres de{' '}
            {formatInt(hovered.trackedIssues)}
          </span>
        </div>
      )}
    </div>
  );
}

export interface LanguageItem {
  language: string;
  freeCount: number;
  totalCount: number;
}

interface LanguageBarListProps {
  items: LanguageItem[];
  onSelectLanguage: (language: string) => void;
}

export function LanguageBarList({ items, onSelectLanguage }: LanguageBarListProps) {
  if (!items.length) {
    return (
      <div className="empty-state">
        <p>Nenhuma linguagem encontrada no recorte atual.</p>
      </div>
    );
  }

  const maxFree = Math.max(...items.map((i) => i.freeCount), 1);

  return (
    <div className="bar-list">
      {items.map((item, idx) => {
        const pctWidth = Math.round((item.freeCount / maxFree) * 100);
        return (
          <button
            key={item.language}
            type="button"
            className="bar-list-btn"
            onClick={() => onSelectLanguage(item.language)}
          >
            <div className="bar-list-head">
              <span className="bar-list-name">{item.language}</span>
              <span className="bar-list-meta num">
                <strong>{formatInt(item.freeCount)}</strong> livres · {formatInt(item.totalCount)} total
              </span>
            </div>
            <div className="bar-track" aria-hidden="true">
              <div
                className={`bar-fill${idx === 0 ? ' lead' : ''}`}
                style={{ width: `${pctWidth}%` }}
              />
            </div>
          </button>
        );
      })}
    </div>
  );
}
