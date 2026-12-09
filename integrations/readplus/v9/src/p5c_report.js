/* 閱讀紀錄統整。教師端與手動驗收腳本使用相同的門檻與摘要。 */
function duration(r) {
  const trail = r.trail || [], events = r.events || [];
  return Math.max(trail.length ? trail[trail.length - 1][0] : 0,
    events.length ? events[events.length - 1].t : 0, r.t || 0);
}

/* 第 1、2 段或無可用基準時，使用暫定固定值。 */
function slowPaceOf(r) {
  const lesson = lessonOf(r.lesson), config = CONFIG.slow;
  const spc = r.dwell.map((ms, i) => ms > 0 ? ms / 1000 / norm(lesson.paras[i].t).length : null);
  const isDone = (i) => !!r.done || r.stage === 'boss' || r.stage === 'end' || i < r.para
    || (i === r.para && (r.stage === 'check' || r.stage === 'key'));
  const rows = spc.map((value, i) => {
    const vals = i < 2 ? [] : spc.slice(0, i).filter((v, j) => v != null && r.dwell[j] >= config.minDwellMs && isDone(j));
    if (!vals.length) {
      const threshold = config.fixed[lesson.level];
      return { value, threshold, slow: value != null && value > threshold, baselineN: 0, m: null, mad: 0, clamped: false, provisional: true };
    }
    const raw = med(vals);
    const m = Math.min(config.maxSecPerChar, Math.max(config.minSecPerChar, raw));
    const mad = vals.length >= config.madMinN ? med(vals.map((v) => Math.abs(v - m))) : 0;
    const threshold = Math.max(m + config.madK * mad, m * config.floorRatio);
    return { value, threshold, slow: value != null && value > threshold, baselineN: vals.length, m, mad, clamped: m !== raw, provisional: false };
  });
  return { spc, rows };
}

function summaryOf(r) {
  const lesson = lessonOf(r.lesson);
  const { rows } = slowPaceOf(r);
  const high = [...r.cp, ...r.boss].filter((q) => q.conf === 'high');
  const low = [...r.cp, ...r.boss].filter((q) => q.conf === 'low');
  const round = (value) => value == null ? null : +value.toFixed(2);
  return {
    student: r.sid,
    lesson: lesson.title,
    level: lesson.level,
    totalSec: Math.round(duration(r) / 1000),
    paragraphs: rows.map((pace, i) => {
      const check = r.cp[i];
      return {
        n: i + 1, sec: Math.round(r.dwell[i] / 1000), secPerChar: round(pace.value),
        slow: pace.slow, slowThresholdSecPerChar: round(pace.threshold),
        baselineN: pace.baselineN, baselineMedian: round(pace.m), baselineMad: round(pace.mad),
        provisional: pace.provisional,
        check: { firstOk: check.firstOk, tries: check.tries.length, usedHint: check.hint1,
          backToText: check.hint2, sawAnswer: check.shown, conf: check.conf },
        keySentenceFound: check.keyHit,
      };
    }),
    regressions: (r.regress || []).slice(-80).map((x) => ({
      from: x.from + 1, to: x.to + 1, stage: String(x.stage || '').slice(0, 20),
    })),
    integration: r.boss.map((q, i) => {
      const last = q.tries[q.tries.length - 1];
      return {
        process: lesson.boss[i].proc, firstOk: q.firstOk, tries: q.tries.length, hints: q.hints, conf: q.conf,
        gradedBy: last ? last.by : null, lastAnswer: last ? String(last.text || '').slice(0, 500) : null,
      };
    }),
    calibration: { hi: high.length, hiWrong: high.filter((q) => q.firstOk === false).length,
      lo: low.length, loRight: low.filter((q) => q.firstOk).length },
  };
}
