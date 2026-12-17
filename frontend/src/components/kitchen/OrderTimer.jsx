import { useEffect, useState } from "react";

function OrderTimer({
  startedAt,
  expectedMinutes = 15,
  endedAt = null,
  now: sharedNow = null,
}) {
  const [localNow, setLocalNow] = useState(() => Date.now());

  useEffect(() => {
    if (endedAt || sharedNow !== null) return;

    const interval = setInterval(() => {
      setLocalNow(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, [endedAt, sharedNow]);

  const start = new Date(startedAt).getTime();
  const currentNow = sharedNow !== null ? sharedNow : localNow;
  const end = endedAt ? new Date(endedAt).getTime() : currentNow;

  if (!startedAt || !Number.isFinite(start) || !Number.isFinite(end)) {
    return <span className="text-slate-400">--:--</span>;
  }

  const elapsedSeconds = Math.max(0, Math.floor((end - start) / 1000));
  const expectedSeconds = Math.max(60, Number(expectedMinutes || 15) * 60);
  const ratio = elapsedSeconds / expectedSeconds;

  const minutes = Math.floor(elapsedSeconds / 60);
  const seconds = elapsedSeconds % 60;

  let colorClass = "font-medium text-emerald-400";
  if (ratio > 1) {
    colorClass = "font-bold text-red-500";
  } else if (ratio >= 0.75) {
    colorClass = "font-semibold text-orange-400";
  }

  return (
    <span className={colorClass}>
      {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
    </span>
  );
}

export default OrderTimer;
