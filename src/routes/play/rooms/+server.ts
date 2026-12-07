import { rooms, writes } from '#lib/server/arcadeRooms.ts';
import type { RequestHandler } from './$types';

const TOO_MANY_REQUESTS = 429;
const SERVICE_UNAVAILABLE = 503;

export const POST: RequestHandler = ({ getClientAddress }) => {
	if (!writes.allow(getClientAddress())) return Response.json({}, { status: TOO_MANY_REQUESTS });
	const room = rooms.open();
	return room ? Response.json(room) : Response.json({}, { status: SERVICE_UNAVAILABLE });
};
