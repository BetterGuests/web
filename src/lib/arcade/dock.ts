/**
 * Where the full-size game has to sit so that its middle shows through the cabinet's screen.
 * Going from this to its natural place, while the page grows by the same amount, reads as one
 * camera moving into the machine.
 */

interface Size {
	readonly w: number;
	readonly h: number;
}

export interface Hole extends Size {
	readonly x: number;
	readonly y: number;
}

export interface Pose {
	readonly x: number;
	readonly y: number;
	readonly scale: number;
	readonly clip: string;
	/** The shares of the canvas that show through the hole. */
	readonly wide: number;
	readonly tall: number;
}

/** The canvas fills the top of the layer; on phones the touch controls sit below it. */
export function dockPose(hole: Hole, canvas: Size, layer: Size, radius: number): Pose {
	const scale = Math.max(hole.w / canvas.w, hole.h / canvas.h);
	const shown = { w: hole.w / scale, h: hole.h / scale };
	const side = (canvas.w - shown.w) / 2;
	const top = (canvas.h - shown.h) / 2;
	const bottom = layer.h - top - shown.h;
	return {
		x: hole.x - side * scale,
		y: hole.y - top * scale,
		scale,
		clip: `inset(${top}px ${side}px ${bottom}px ${side}px round ${radius / scale}px)`,
		wide: shown.w / canvas.w,
		tall: shown.h / canvas.h
	};
}

export const moveTo = (x: number, y: number, scale: number): string =>
	`translate(${x}px, ${y}px) scale(${scale})`;

/** The page's matching move. `at` is the page's top left corner in the window. */
export function pageZoom(pose: Pose, at: { readonly x: number; readonly y: number }): string {
	const zoom = 1 / pose.scale;
	return moveTo((zoom - 1) * at.x - zoom * pose.x, (zoom - 1) * at.y - zoom * pose.y, zoom);
}

/** What the 404 page needs from the game to move it in and out of the cabinet. */
export interface DockedGame {
	layer: () => HTMLElement;
	canvasSize: () => Size;
	frame: (wide: number, tall: number) => void;
	enter: () => void;
	leave: () => void;
}
