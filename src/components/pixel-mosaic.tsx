/**
 * Crisp 8-bit grey pixel-staircase mosaic accent matching design.md.
 */
export function PixelMosaic({
  variant = "light",
  align = "left",
}: {
  variant?: "light" | "dark";
  align?: "left" | "right";
}) {
  const primary = variant === "dark" ? "#3a3a3f" : "#e8e7eb";
  const secondary = variant === "dark" ? "#292830" : "#f2f1f5";
  const accent = variant === "dark" ? "#45424d" : "#d1d0d3";

  const blocks = [
    { x: 0, y: 40, c: primary },
    { x: 20, y: 40, c: secondary },
    { x: 40, y: 40, c: accent },
    { x: 60, y: 40, c: primary },
    { x: 80, y: 40, c: secondary },
    { x: 0, y: 20, c: secondary },
    { x: 20, y: 20, c: accent },
    { x: 40, y: 20, c: primary },
    { x: 0, y: 0, c: primary },
    { x: 20, y: 0, c: secondary },
  ];

  return (
    <svg
      width="100"
      height="60"
      viewBox="0 0 100 60"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${
        align === "right" ? "scale-x-[-1]" : ""
      }`}
    >
      {blocks.map((b, i) => (
        <rect key={i} x={b.x} y={b.y} width="20" height="20" fill={b.c} />
      ))}
    </svg>
  );
}
