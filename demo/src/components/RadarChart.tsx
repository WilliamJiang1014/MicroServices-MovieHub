import { labels } from "../search";
export default function RadarChart({
  bars,
}: {
  bars: { i: number; value: number }[];
}) {
  const point = (i: number, r: number) => {
    const t = (2 * Math.PI * i) / bars.length;
    return [140 + Math.sin(t) * r, 100 - Math.cos(t) * r];
  };
  const shape = (n?: number) =>
    bars.map((b, i) => point(i, (n ?? b.value) * 7).join(",")).join(" ");
  return (
    <svg
      className="radar"
      viewBox="-6 -10 292 220"
      role="img"
      aria-label="Rating comparison out of ten"
    >
      {[2, 4, 6, 8, 10].map((n) => (
        <polygon
          key={n}
          points={shape(n)}
          fill="none"
          stroke="currentColor"
          opacity=".32"
        />
      ))}
      {bars.map((b, i) => {
        const [x, y] = point(i, 70),
          [tx, ty] = point(i, 94);
        return (
          <g key={i}>
            <path
              d={"M140 100 L" + x + " " + y}
              stroke="currentColor"
              opacity=".35"
            />
            <text
              x={tx}
              y={ty + 4}
              textAnchor="middle"
              fill="currentColor"
              fontSize="14"
            >
              {b.i === 2 ? "RT" : labels[b.i]}
            </text>
          </g>
        );
      })}
      <polygon
        points={shape()}
        fill="#957bff55"
        stroke="#997cff"
        strokeWidth="2"
      />
    </svg>
  );
}
