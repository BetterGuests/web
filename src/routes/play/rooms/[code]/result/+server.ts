import { createHash } from 'node:crypto';
import { MAX_REPLAY, readRecording, replay } from '#lib/arcade/replay.ts';
import { rooms, writes } from '#lib/server/arcadeRooms.ts';
import type { RequestHandler } from './$types';

const BAD_REQUEST = 400;
const FORBIDDEN = 403;
const TOO_MANY_REQUESTS = 429;
/** Two recordings, with room for escaped characters. */
const MAX_LENGTH = MAX_REPLAY * 5;

export const GET: RequestHandler = ({ params, request, url }) => {
	const key = request.headers.get('x-room-key') ?? '';
	const verdict = rooms.verdict(params.code, key, Number(url.searchParams.get('match')));
	return Response.json(verdict ?? {}, {
		status: verdict ? 200 : FORBIDDEN,
		headers: { 'cache-control': 'no-store' }
	});
};

export const POST: RequestHandler = async ({ params, request, getClientAddress }) => {
	if (!writes.allow(getClientAddress())) {
		return Response.json({}, { status: TOO_MANY_REQUESTS });
	}
	if (Number(request.headers.get('content-length') ?? Infinity) > MAX_LENGTH) {
		return Response.json({}, { status: BAD_REQUEST });
	}
	const recording = readRecording(await request.json().catch(() => null));
	if (!recording) return Response.json({}, { status: BAD_REQUEST });
	const { match, fighters, pads } = recording;
	const print = createHash('sha256')
		.update(JSON.stringify([fighters, pads]))
		.digest('base64url');
	const key = request.headers.get('x-room-key') ?? '';
	const verdict = rooms.report(params.code, key, match, print, () => replay(recording));
	return Response.json(verdict ?? {}, { status: verdict ? 200 : FORBIDDEN });
};
