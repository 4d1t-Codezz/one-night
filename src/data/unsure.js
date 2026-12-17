// What the sources do not settle about one date. Shown in the picker next to any fact, so a guess never looks like one.
export function unsure(s) {
  if (s.stage === 'globe-2026' && s.upcoming) return 'We assume the globe will be used again. That is not confirmed.';
  if (s.stage === 'globe-2026' && !['Inglewood', 'Chicago'].includes(s.city)) return 'The globe is confirmed for Los Angeles and Chicago. We could not confirm it for this date.';
  if (s.stage === 'yeezus' && s.date >= '2014') return 'We could not confirm that this later date used the full mountain set.';
  return '';
}
