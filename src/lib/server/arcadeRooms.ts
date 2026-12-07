import { createAttemptLimiter } from '#lib/server/attempts.ts';
import { createRooms } from '#lib/server/rooms.ts';

const WINDOW_MS = 10 * 60 * 1000;
const MAX_WRITES = 200;

export const rooms = createRooms();
/** Generous, because behind a proxy many visitors can share one address. */
export const writes = createAttemptLimiter(MAX_WRITES, WINDOW_MS);
