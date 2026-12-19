// Persian dictionary: assembled from the parts below. Key = exact English string.
import { UI } from './fa-ui.js';
import { JS, PATTERNS } from './fa-js.js';
import { GAMES } from './fa-games.js';
import { DESCRIPTIONS } from './fa-descriptions.js';

export const FA = { ...UI, ...JS, ...GAMES, ...DESCRIPTIONS };
export const FA_PATTERNS = PATTERNS;
