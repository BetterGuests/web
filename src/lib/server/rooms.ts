import { randomBytes, randomInt } from 'node:crypto';

/**
 * Introduces two players of the arcade game. The friend leaves an offer, the host leaves an
 * answer, and from then on their browsers talk directly. Nothing is saved, and the room is
 * forgotten after a few minutes. In memory, so it needs the web server to run as one process.
 */

/** No letters or digits that look alike. */
const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;
const ROOM_MS = 15 * 60 * 1000;
const MAX_ROOMS = 500;

interface Room {
	key: string;
	opened: number;
	offer: string | null;
	answer: string | null;
}

export function createRooms(now: () => number = Date.now) {
	const rooms = new Map<string, Room>();

	function find(code: string): Room | undefined {
		const room = rooms.get(code);
		if (room && now() - room.opened < ROOM_MS) return room;
		rooms.delete(code);
		return undefined;
	}

	return {
		/** Returns null when every room is taken. The key proves who the host is. */
		open(): { code: string; key: string } | null {
			for (const code of rooms.keys()) find(code);
			if (rooms.size >= MAX_ROOMS) return null;
			let code: string;
			do {
				code = Array.from(
					{ length: CODE_LENGTH },
					() => CODE_LETTERS[randomInt(CODE_LETTERS.length)]
				).join('');
			} while (rooms.has(code));
			const key = randomBytes(16).toString('base64url');
			rooms.set(code, { key, opened: now(), offer: null, answer: null });
			return { code, key };
		},
		/** The first friend to arrive takes the seat. */
		join(code: string, offer: string): 'ok' | 'missing' | 'full' {
			const room = find(code);
			if (!room) return 'missing';
			if (room.offer !== null) return 'full';
			room.offer = offer;
			return 'ok';
		},
		answer(code: string, key: string, answer: string): boolean {
			const room = find(code);
			if (room?.key !== key || room.offer === null) return false;
			room.answer = answer;
			return true;
		},
		/** The host sees the offer; anyone else sees only the answer. */
		look(
			code: string,
			key: string | null
		): { offer?: string | null; answer?: string | null } | null {
			const room = find(code);
			if (!room) return null;
			return key === room.key ? { offer: room.offer } : { answer: room.answer };
		}
	};
}
