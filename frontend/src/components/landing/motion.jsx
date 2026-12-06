import { motion } from "framer-motion";
import { useRef } from "react";

/* fade + rise when scrolled into view */
export const Reveal = ({ children, delay = 0, y = 28, className = "", as = "div" }) => {
  const M = motion[as] || motion.div;
  return (
    <M
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </M>
  );
};

/* card that tilts in 3D towards the pointer */
export const TiltCard = ({ children, className = "" }) => {
  const ref = useRef(null);
  const fine = typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches;

  const move = (e) => {
    if (!fine) return;
    const el = ref.current;
    const b = el.getBoundingClientRect();
    const px = (e.clientX - b.left) / b.width - 0.5;
    const py = (e.clientY - b.top) / b.height - 0.5;
    el.style.setProperty("--ry", `${px * 12}deg`);
    el.style.setProperty("--rx", `${-py * 12}deg`);
  };
  const leave = () => {
    const el = ref.current;
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--rx", "0deg");
  };

  return (
    <div className="tiltWrap">
      <div ref={ref} className={`tiltCard ${className}`} onMouseMove={move} onMouseLeave={leave}>
        {children}
      </div>
    </div>
  );
};

/* page-level fade for public pages */
export const PageFade = ({ children }) => (
  <motion.div
    initial={{ opacity: 0, y: 14 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
  >
    {children}
  </motion.div>
);
