/** A realistic vegetable drifting beside the content. Purely decorative. drift: parallax strength. */
export default function FloatingVeg({ kind, width, height, drift, className, delay = 0 }) {
  return (
    <div data-drift={drift} aria-hidden="true" className={`pointer-events-none absolute ${className}`}>
      <img src={`/img/cut-${kind}.webp`} width={width} height={height} loading="lazy" alt="" className="veg-float w-full" style={{ animationDelay: `${delay}s` }} />
    </div>
  );
}
