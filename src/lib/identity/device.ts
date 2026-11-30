export type Device = 'desktop' | 'tablet' | 'phone';

export interface Screen {
	readonly finePointer: boolean;
	readonly width: number;
	readonly height: number;
}

const TABLET_SHORT_SIDE = 600;

export function deviceFor({ finePointer, width, height }: Screen): Device {
	if (finePointer) return 'desktop';
	return Math.min(width, height) >= TABLET_SHORT_SIDE ? 'tablet' : 'phone';
}

export function currentDevice(): Device {
	return deviceFor({
		finePointer: window.matchMedia('(pointer: fine)').matches,
		width: window.screen.width,
		height: window.screen.height
	});
}
