const REVEAL_LINE = 0.75;

export function scrollTrail(onprogress: (progress: number) => void) {
	return (node: HTMLElement) => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		let frame = 0;
		const measure = () => {
			frame = 0;
			const { top, height } = node.getBoundingClientRect();
			onprogress(Math.min(1, Math.max(0, (innerHeight * REVEAL_LINE - top) / height)));
		};
		const queue = () => {
			frame ||= requestAnimationFrame(measure);
		};
		measure();
		addEventListener('scroll', queue, { passive: true });
		addEventListener('resize', queue);
		return () => {
			cancelAnimationFrame(frame);
			removeEventListener('scroll', queue);
			removeEventListener('resize', queue);
		};
	};
}
