import { needsIssuer } from '#lib/identity/issuers.ts';
import type { IdSession, Side } from '#lib/identity/types.ts';

export type CaptureStep = 'kind' | 'issuer' | 'review' | Side;

export function captureSteps(askIssuer: boolean, sides: readonly Side[]): CaptureStep[] {
	return ['kind', ...(askIssuer ? (['issuer'] as const) : []), ...sides, 'review'];
}

export function nextOpenStep(sides: readonly Side[], uploaded: readonly Side[]): CaptureStep {
	return sides.find((side) => !uploaded.includes(side)) ?? 'review';
}

export function openingCaptureStep(session: IdSession, sides: readonly Side[]): CaptureStep {
	if (!session.documentType) return 'kind';
	if (needsIssuer(session.documentType)) return 'issuer';
	return nextOpenStep(sides, session.sidesUploaded);
}

export function stepBefore(
	steps: readonly CaptureStep[],
	step: CaptureStep,
	locked: boolean
): CaptureStep | null {
	const previous = steps[steps.indexOf(step) - 1];
	if (!previous || (locked && previous === 'kind')) return null;
	return previous;
}
