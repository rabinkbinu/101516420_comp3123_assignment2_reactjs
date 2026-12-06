import { useEffect, useState } from 'react';

/** Seconds left until `untilMs` (a timestamp). Used to lock forms after a 429. */
export default function useCountdown(untilMs) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!untilMs || untilMs <= Date.now()) return undefined;
    const id = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= untilMs) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, [untilMs]);
  return untilMs ? Math.max(0, Math.ceil((untilMs - now) / 1000)) : 0;
}
