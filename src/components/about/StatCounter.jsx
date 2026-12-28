import { useEffect, useRef } from "react";
import { animate, motion, useInView, useMotionValue, useTransform } from "motion/react";
import { useStill } from "../../hooks/useMedia";

/** One figure that counts up the first time it is seen. Screen readers get the final value at once. */
export default function StatCounter({ value, suffix = "", label, delay = 0 }) {
  const ref = useRef(null);
  const seen = useInView(ref, { once: true, amount: 0.6 });
  const still = useStill();
  const n = useMotionValue(0);
  const shown = useTransform(n, (v) => Math.round(v) + suffix);

  useEffect(() => {
    if (still) return n.set(value);
    if (!seen) return;
    const run = animate(n, value, { duration: 1.6, delay, ease: [0.16, 1, 0.3, 1] });
    return () => run.stop();
  }, [seen, still, value, delay, n]);

  return (
    <div ref={ref} className="stat group">
      <dt className="stat-label">{label}</dt>
      <dd className="stat-value display">
        <span className="sr-only">{value + suffix}</span>
        <motion.span aria-hidden="true">{shown}</motion.span>
      </dd>
    </div>
  );
}
