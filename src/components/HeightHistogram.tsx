import { bin } from 'd3-array';
import { scaleLinear } from 'd3-scale';

interface Props {
  values: number[];
  selectedRange: [number, number] | null;
  onSelect: (range: [number, number]) => void;
  onReset: () => void;
  unit: string;
}

export function HeightHistogram({ values, selectedRange, onSelect, onReset, unit }: Props) {
  if (!values.length) return null;
  const bins = bin().thresholds(12)(values);
  const max = Math.max(...bins.map(item => item.length), 1);
  const x = scaleLinear().domain([bins[0].x0 ?? 0, bins[bins.length - 1].x1 ?? 1]).range([0, 228]);
  const y = scaleLinear().domain([0, max]).range([84, 0]);
  return <section className="histogram">
    <div className="histogram-head"><span>属性分布 <small>{unit}</small></span><button onClick={onReset}>範囲を戻す</button></div>
    <svg viewBox="0 0 228 100" role="img" aria-label={`${unit}の分布。棒を選ぶと色分け範囲を変更します。`}>
      <line x1="0" x2="228" y1="84" y2="84" stroke="#7d915d" />
      {bins.map((item, index) => {
        const start = item.x0 ?? 0;
        const end = item.x1 ?? 0;
        const x0 = x(start);
        const x1 = x(end);
        const active = selectedRange?.[0] === start && selectedRange?.[1] === end;
        return <rect
          key={index}
          x={x0 + 1}
          y={y(item.length)}
          width={Math.max(1, x1 - x0 - 2)}
          height={84 - y(item.length)}
          fill={active ? '#ff9b39' : '#a4e34a'}
          tabIndex={0}
          role="button"
          aria-label={`${start.toFixed(1)}–${end.toFixed(1)} ${unit}: ${item.length}件`}
          onClick={() => onSelect([start, end])}
          onKeyDown={event => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              onSelect([start, end]);
            }
          }}
        />;
      })}
      <text x="0" y="99" fill="#c8d2bb" fontSize="9">{(bins[0].x0 ?? 0).toFixed(1)}</text>
      <text x="228" y="99" textAnchor="end" fill="#c8d2bb" fontSize="9">{(bins[bins.length - 1].x1 ?? 0).toFixed(1)}</text>
    </svg>
    <p>棒を選ぶと3Dの色範囲が変わります。数値集計は変わりません。</p>
  </section>;
}
