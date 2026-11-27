export const HOLD_MS = 350;
export const SLOP_PX = 10;

interface Options {
	onmove: (dx: number, dy: number) => void;
	onhold: (holding: boolean) => void;
}

export function holdToDrag(target: EventTarget, { onmove, onhold }: Options): () => void {
	let timer: ReturnType<typeof setTimeout> | undefined;
	let from: { x: number; y: number } | undefined;
	let holding = false;

	const fingerOf = (event: Event) => {
		const { touches } = event as TouchEvent;
		const finger = touches.length === 1 ? touches[0] : undefined;
		return finger && { x: finger.clientX, y: finger.clientY };
	};

	function release() {
		clearTimeout(timer);
		from = undefined;
		if (!holding) return;
		holding = false;
		onhold(false);
	}

	function press(event: Event) {
		release();
		from = fingerOf(event);
		if (!from) return;
		timer = setTimeout(() => {
			holding = true;
			onhold(true);
		}, HOLD_MS);
	}

	function move(event: Event) {
		const at = fingerOf(event);
		if (!from || !at) {
			release();
			return;
		}
		if (holding) {
			event.preventDefault();
			onmove(at.x - from.x, at.y - from.y);
			from = at;
			return;
		}
		if (Math.hypot(at.x - from.x, at.y - from.y) > SLOP_PX) release();
	}

	function keepMenuClosed(event: Event) {
		event.preventDefault();
	}

	const listeners = [
		['touchstart', press],
		['touchmove', move],
		['touchend', release],
		['touchcancel', release],
		['contextmenu', keepMenuClosed]
	] as const;
	for (const [type, listener] of listeners) {
		target.addEventListener(type, listener, { passive: false });
	}

	return () => {
		release();
		for (const [type, listener] of listeners) target.removeEventListener(type, listener);
	};
}
