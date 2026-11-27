export interface Lean {
	x: number;
	y: number;
}

const clamp = (value: number) => Math.min(1, Math.max(-1, value));

export function leanToward(
	cursor: Lean,
	box: { left: number; top: number; width: number; height: number },
	reach: number
): Lean {
	return {
		x: clamp((cursor.x - (box.left + box.width / 2)) / reach),
		y: clamp((cursor.y - (box.top + box.height / 2)) / reach)
	};
}
