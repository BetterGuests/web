import { rooms, writes } from '#lib/server/arcadeRooms.ts';
import type { RequestHandler } from './$types';

const BAD_REQUEST = 400;
const FORBIDDEN = 403;
const NOT_FOUND = 404;
const CONFLICT = 409;
const TOO_MANY_REQUESTS = 429;
/** A connection description is usually under 2 KB. */
const MAX_LENGTH = 12_000;

const isDescription = (value: unknown): value is string =>
	typeof value === 'string' && value.length > 0 && value.length <= MAX_LENGTH;

export const GET: RequestHandler = ({ params, request }) => {
	const room = rooms.look(params.code, request.headers.get('x-room-key'));
	return Response.json(room ?? {}, {
		status: room ? 200 : NOT_FOUND,
		headers: { 'cache-control': 'no-store' }
	});
};

export const POST: RequestHandler = async ({ params, request, getClientAddress }) => {
	if (!writes.allow(getClientAddress())) return Response.json({}, { status: TOO_MANY_REQUESTS });
	if (Number(request.headers.get('content-length') ?? Infinity) > MAX_LENGTH * 2) {
		return Response.json({}, { status: BAD_REQUEST });
	}
	const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
	if (isDescription(body?.offer)) {
		const joined = rooms.join(params.code, body.offer);
		if (typeof joined === 'object') return Response.json(joined);
		return Response.json({}, { status: joined === 'full' ? CONFLICT : NOT_FOUND });
	}
	if (isDescription(body?.answer)) {
		const key = request.headers.get('x-room-key') ?? '';
		return Response.json(
			{},
			{ status: rooms.answer(params.code, key, body.answer) ? 200 : FORBIDDEN }
		);
	}
	return Response.json({}, { status: BAD_REQUEST });
};
