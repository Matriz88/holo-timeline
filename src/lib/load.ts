import { getCollection } from 'astro:content';
import { findDataErrors } from './check';
import { sortEvents, type TimelineEvent } from './timeline';

export async function loadTimeline() {
  const [yearEntries, talentEntries, branchEntries, faceEntries] = await Promise.all([
    getCollection('years'),
    getCollection('talents'),
    getCollection('branches'),
    getCollection('faces'),
  ]);

  const branches = branchEntries.map(({ id, data: { colorDark, ...data } }) => ({
    ...data,
    id,
    color: colorDark ? `light-dark(${data.color}, ${colorDark})` : data.color,
    mergesInto: data.mergesInto?.id,
  }));
  const faces = new Map(faceEntries.map(({ id, data }) => [id, data]));
  const talents = talentEntries.map(({ id, data }) => ({ ...data, id, branch: data.branch.id, face: faces.get(id) }));
  const years = yearEntries.map((entry) => ({
    file: entry.filePath ?? `src/content/events/${entry.id}.yaml`,
    year: entry.data.year,
    events: entry.data.events.map((event): TimelineEvent => ({
      ...event,
      branch: event.branch.id,
      talents: event.talents.map((t) => t.id),
      moments: event.moments.map((m) => ({ ...m, talents: m.talents.map((t) => t.id) })),
    })),
  }));

  const errors = findDataErrors({ years, talents, branches, faces: [...faces.keys()] });
  if (errors.length > 0) throw new Error(`Invalid timeline data:\n- ${errors.join('\n- ')}`);

  return {
    events: sortEvents(years.flatMap((y) => y.events)),
    talents: new Map(talents.map((t) => [t.id, t])),
    branches: new Map(branches.map((b) => [b.id, b])),
  };
}
