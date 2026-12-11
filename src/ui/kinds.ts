import type { BoothKind } from '../domain/booth';

/** Glyph shown in the map pin, badges and chips for each kind. */
export const KIND_GLYPH: Record<BoothKind, string> = {
  analog: '◐',
  retro_digital: '✦',
  self_studio: '❀',
  sticker: '♥',
  other: '★',
};
