export interface Filterable {
  id: string;
  branch: string;
  type: string;
  talents: readonly string[];
  highlight: boolean;
  sensitive: boolean;
}

export interface FilterState {
  branches: ReadonlySet<string>;
  types: ReadonlySet<string>;
  talent: string;
  highlightsOnly: boolean;
  sensitive: boolean;
}

export function available<T extends { sensitive: boolean }>(events: readonly T[], sensitive: boolean): T[] {
  return events.filter((event) => sensitive || !event.sensitive);
}

export function filterEvents<T extends Filterable>(events: readonly T[], state: FilterState) {
  const matches = events.filter(
    (event) =>
      (!state.highlightsOnly || event.highlight) &&
      (state.branches.size === 0 || state.branches.has(event.branch)) &&
      (state.types.size === 0 || state.types.has(event.type)) &&
      (!state.talent || event.talents.includes(state.talent)),
  );
  const shown = available(matches, state.sensitive);
  return { pool: available(events, state.sensitive), shown, withheld: matches.length - shown.length };
}

export function isSensitive(events: readonly Filterable[], id: string): boolean {
  return events.some((event) => event.id === id && event.sensitive);
}
