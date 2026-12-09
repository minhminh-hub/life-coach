// SM-2 rút gọn. quality: 1 = Quên, 3 = Khó, 4 = Được, 5 = Dễ
export function nextSchedule(prev, quality) {
  let ease = prev?.ease_factor ?? 2.5;
  let reps = prev?.repetitions ?? 0;
  let interval = prev?.interval_days ?? 1;

  if (quality < 3) {
    reps = 0;
    interval = 1;
  } else {
    reps += 1;
    if (reps === 1) interval = 1;
    else if (reps === 2) interval = 3;
    else interval = Math.round(interval * ease);
  }
  ease = Math.max(1.3, ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
  const next = new Date(Date.now() + interval * 86400000);
  return {
    ease_factor: Number(ease.toFixed(2)),
    repetitions: reps,
    interval_days: interval,
    next_review_at: next.toISOString(),
    last_score: quality,
  };
}
