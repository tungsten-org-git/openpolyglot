// Skill-pillar mastery selectors. Pure functions over saved state + data/skills.json.
// Mastery combines accuracy with coverage: 12 recorded answers fill the coverage bar.
export const COVERAGE_TARGET = 12;

export function pillarById(data, pillarId) {
  return (data?.skills?.pillars || []).find((pillar) => pillar.id === pillarId) || null;
}

export function pillarStats(state, pillarId) {
  const items = state?.skills?.pillars?.[pillarId]?.items || {};
  let correct = 0;
  let attempts = 0;
  let practised = 0;
  for (const item of Object.values(items)) {
    const tries = Math.max(0, Number(item?.attempts) || 0);
    const wins = Math.min(tries, Math.max(0, Number(item?.correct) || 0));
    if (tries > 0) practised += 1;
    attempts += tries;
    correct += wins;
  }
  const accuracy = attempts ? correct / attempts : 0;
  const coverage = Math.min(1, attempts / COVERAGE_TARGET);
  const mastery = Math.round(accuracy * coverage * 100);
  return {
    attempts,
    correct,
    practised,
    accuracy: Math.round(accuracy * 100),
    coverage: Math.round(coverage * 100),
    mastery
  };
}

export function allPillarStats(state, data) {
  return (data?.skills?.pillars || []).map((pillar) => ({ ...pillar, stats: pillarStats(state, pillar.id) }));
}

/** Overall mastery is the mean mastery of the five (or however many) pillars. */
export function overallPillarMastery(state, data) {
  const list = allPillarStats(state, data);
  if (!list.length) return 0;
  return Math.round(list.reduce((sum, pillar) => sum + pillar.stats.mastery, 0) / list.length);
}

/** A short descriptor for a 0–100 mastery score. */
export function masteryLabel(score) {
  if (score >= 85) return 'Strong';
  if (score >= 60) return 'Solid';
  if (score >= 30) return 'Developing';
  if (score > 0) return 'Starting';
  return 'Not started';
}
