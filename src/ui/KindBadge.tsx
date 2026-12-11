import { BOOTH_KIND_LABELS, type BoothKind } from '../domain/booth';
import { KIND_GLYPH } from './kinds';

export function KindBadge({ kind }: { kind: BoothKind }) {
  return (
    <span className={`kind-badge kind-${kind}`}>
      <span aria-hidden="true">{KIND_GLYPH[kind]}</span> {BOOTH_KIND_LABELS[kind]}
    </span>
  );
}
