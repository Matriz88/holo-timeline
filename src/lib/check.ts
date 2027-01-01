export interface CheckInput {
  years: {
    file: string;
    year: number;
    events: {
      id: string;
      date: string;
      branch: string;
      talents: string[];
      moments: { talents: string[] }[];
    }[];
  }[];
  talents: { id: string; branch: string; image?: string | undefined }[];
  branches: { id: string; end?: string | undefined; mergesInto?: string | undefined }[];
  faces: string[];
}

const TALENTS_FILE = 'src/data/talents.yaml';
const BRANCHES_FILE = 'src/data/branches.yaml';
const FACES_FILE = 'src/data/faces.yaml';

export function findDataErrors({ years, talents, branches, faces }: CheckInput): string[] {
  const errors: string[] = [];
  const branchIds = new Set(branches.map((b) => b.id));
  const branchEnds = new Map(branches.map((b) => [b.id, b.end]));
  const talentIds = new Set(talents.map((t) => t.id));
  const eventFiles = new Map<string, string>();

  for (const branch of branches) {
    if (branch.mergesInto && !branchIds.has(branch.mergesInto)) {
      errors.push(`${BRANCHES_FILE}: branch "${branch.id}" merges into unknown branch "${branch.mergesInto}"`);
    }
  }
  for (const talent of talents) {
    if (!branchIds.has(talent.branch)) {
      errors.push(`${TALENTS_FILE}: talent "${talent.id}" has unknown branch "${talent.branch}"`);
    }
    if (talent.image && !faces.includes(talent.id)) {
      errors.push(`${TALENTS_FILE}: talent "${talent.id}" has an image but no face in ${FACES_FILE}`);
    }
  }
  for (const id of faces) {
    if (!talentIds.has(id)) errors.push(`${FACES_FILE}: unknown talent "${id}"`);
  }

  for (const { file, year, events } of years) {
    if (!file.endsWith(`/${year}.yaml`)) {
      errors.push(`${file}: the file declares year ${year}, which does not match its name`);
    }
    for (const event of events) {
      const where = `${file}: event "${event.id}"`;
      const other = eventFiles.get(event.id);
      if (other) errors.push(`${where}: duplicate id, already used in ${other}`);
      eventFiles.set(event.id, file);

      if (Number(event.date.slice(0, 4)) !== year) {
        errors.push(`${where}: date ${event.date} is outside year ${year}`);
      }
      if (!branchIds.has(event.branch)) errors.push(`${where}: unknown branch "${event.branch}"`);
      const end = branchEnds.get(event.branch);
      if (end && event.date > end) {
        errors.push(`${where}: date ${event.date} is after branch "${event.branch}" ended on ${end}`);
      }
      for (const id of event.talents) {
        if (!talentIds.has(id)) errors.push(`${where}: unknown talent "${id}"`);
      }
      event.moments.forEach((moment, i) => {
        for (const id of moment.talents) {
          if (!talentIds.has(id)) errors.push(`${where}, moment ${i + 1}: unknown talent "${id}"`);
        }
      });
    }
  }
  return errors;
}
