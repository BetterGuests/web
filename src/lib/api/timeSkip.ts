import { api } from '#lib/api/api.ts';
import { readArray } from '#lib/api/json.ts';
import { offeredStages, type TimeSkipStage } from '#lib/testing/timeSkip.ts';

function pathFor(bookingId: string): string {
	return `/api/v1/test/bookings/${encodeURIComponent(bookingId)}/time-skip`;
}

export async function timeSkipStages(bookingId: string) {
	return offeredStages(readArray(await api(pathFor(bookingId)), 'stages'));
}

export async function skipTime(bookingId: string, stage: TimeSkipStage): Promise<void> {
	await api(pathFor(bookingId), { method: 'POST', body: { stage } });
}
