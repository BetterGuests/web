import { drawOtter } from '#lib/otter/otterRig.js';
import { sendOffAt } from '#lib/otter/sendOffPath.ts';
import { prefersReducedMotion } from '#lib/ui/motion.ts';

const SIZE_MAX = 170;
const SIZE_SHARE = 0.4;
const ENVELOPE = { x: 0.6, y: 0.56, width: 0.24, height: 0.16, tilt: -0.14 };

function drawEnvelope(context: CanvasRenderingContext2D, side: number, cycle: number) {
	const bob = Math.abs(Math.cos(cycle * Math.PI * 2)) * side * 0.025;
	const width = side * ENVELOPE.width;
	const height = side * ENVELOPE.height;
	context.setTransform(1, 0, 0, 1, side * ENVELOPE.x, side * ENVELOPE.y - bob);
	context.rotate(ENVELOPE.tilt);
	context.fillStyle = '#fff8ee';
	context.strokeStyle = '#351710';
	context.lineWidth = side * 0.008;
	context.lineJoin = 'round';
	context.beginPath();
	context.roundRect(0, 0, width, height, side * 0.012);
	context.fill();
	context.stroke();
	context.beginPath();
	context.moveTo(0, 0);
	context.lineTo(width / 2, height * 0.6);
	context.lineTo(width, 0);
	context.stroke();
}

export function otterSendOff(): void {
	if (prefersReducedMotion()) return;
	const canvas = document.createElement('canvas');
	const context = canvas.getContext('2d');
	if (!context) return;
	const viewportWidth = document.documentElement.clientWidth;
	const size = Math.min(SIZE_MAX, viewportWidth * SIZE_SHARE);
	canvas.width = canvas.height = Math.round(size * window.devicePixelRatio);
	canvas.setAttribute('aria-hidden', 'true');
	canvas.dataset.otter = 'send-off';
	canvas.style.cssText = `position:fixed;left:0;bottom:0;z-index:70;width:${size}px;height:${size}px;pointer-events:none;transform:translateX(${-size}px)`;
	document.body.append(canvas);

	let started: number | undefined;
	const tick = (now: number) => {
		started ??= now;
		const frame = sendOffAt(now - started, viewportWidth, size);
		if (frame.done) {
			canvas.remove();
			return;
		}
		canvas.style.transform = `translateX(${frame.x}px)`;
		drawOtter(context, 'scurry', frame.cycle);
		drawEnvelope(context, canvas.width, frame.cycle);
		requestAnimationFrame(tick);
	};
	requestAnimationFrame(tick);
}
