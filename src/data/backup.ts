import type { UserData } from '../domain/userData';
import { migrate } from './UserDataRepository';

/**
 * Export / import of the local data as a JSON file.
 * Since v1 is local-only, this is how the two phones can exchange their list
 * (AirDrop / Messages via the iOS share sheet) and how to back up.
 */
export async function exportUserData(data: UserData): Promise<'shared' | 'downloaded'> {
  const stamp = new Date().toISOString().slice(0, 10);
  const file = new File([JSON.stringify(data, null, 2)], `photospot-${stamp}.json`, {
    type: 'application/json',
  });

  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title: 'PhotoSpot — sauvegarde' });
    return 'shared';
  }
  const url = URL.createObjectURL(file);
  const a = Object.assign(document.createElement('a'), { href: url, download: file.name });
  a.click();
  URL.revokeObjectURL(url);
  return 'downloaded';
}

export async function readBackupFile(file: File): Promise<UserData> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    throw new Error("Ce fichier n'est pas du JSON valide.");
  }
  if ((parsed as Partial<UserData> | null)?.version !== 1) {
    throw new Error("Ce fichier n'est pas une sauvegarde PhotoSpot.");
  }
  return migrate(parsed);
}

/**
 * Union of two lists: favorites OR'ed, earliest visit date kept, notes concatenated,
 * custom booths deduplicated by id. Lets each partner import the other's file
 * without losing their own data.
 */
export function mergeUserData(a: UserData, b: UserData): UserData {
  const states = { ...a.states };
  for (const [id, sb] of Object.entries(b.states)) {
    const sa = states[id];
    if (!sa) {
      states[id] = sb;
      continue;
    }
    const notes = [sa.note, sb.note].filter((n): n is string => Boolean(n?.trim()));
    states[id] = {
      favorite: sa.favorite || sb.favorite || undefined,
      doneAt: [sa.doneAt, sb.doneAt].filter(Boolean).sort()[0],
      rating: sa.rating ?? sb.rating,
      note: [...new Set(notes)].join('\n') || undefined,
    };
  }
  const custom = new Map(a.customBooths.map((c) => [c.id, c]));
  b.customBooths.forEach((c) => custom.has(c.id) || custom.set(c.id, c));
  return { version: 1, states, customBooths: [...custom.values()] };
}
