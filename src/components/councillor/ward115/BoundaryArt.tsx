import { boundaryPath } from "@/lib/ward115Data";

export function BoundaryArt({
  className = "",
  path,
  ariaLabel = "Ward boundary outline",
}: {
  className?: string;
  path?: string | undefined;
  ariaLabel?: string;
}) {
  const d = path ?? boundaryPath();
  return (
    <svg
      viewBox="0 0 800 800"
      fill="none"
      className={`boundary-art ${className}`}
      aria-label={ariaLabel}
      role="img"
    >
      <g className="boundary-contours">
        {[1.38, 1.28, 1.18, 1.08, 1, 0.94, 0.88, 0.82, 0.76, 0.7].map((scale, i) => (
          <path
            key={scale}
            d={d}
            transform={`translate(400 400) scale(${scale}) translate(-400 -400)`}
            className={i === 4 ? "boundary-main" : "boundary-contour"}
          />
        ))}
      </g>
      <path d="M50 400H750 M400 50V750" className="boundary-axis" />
      <circle cx="400" cy="400" r="7" className="boundary-dot" />
    </svg>
  );
}
