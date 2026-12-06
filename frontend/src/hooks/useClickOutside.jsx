import { useEffect, useRef } from 'react';

/**
 * Calls `onClose` when a click happens outside the returned ref's element,
 * or when Escape is pressed. Only listens while `active` is true.
 */
export default function useClickOutside(active, onClose) {
  const ref = useRef(null);

  useEffect(() => {
    if (!active) return;

    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose();
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [active, onClose]);

  return ref;
}