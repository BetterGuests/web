export type IconMotion = 'enter' | 'pick' | 'still';

export function iconMotion(option: string, picked: string | null): IconMotion {
	if (picked === null) return 'enter';
	return picked === option ? 'pick' : 'still';
}
