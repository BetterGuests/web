import type { PmsProvider } from '../content/pmsProviders.ts';

export interface PmsHandoff {
	provider: PmsProvider;
	pass: string;
}

let held: PmsHandoff | null = null;

export function holdPmsPass(handoff: PmsHandoff): void {
	held = handoff;
}

export function takePmsPass(): PmsHandoff | null {
	const handoff = held;
	held = null;
	return handoff;
}
