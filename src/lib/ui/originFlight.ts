export interface FlightBox {
	readonly left: number;
	readonly top: number;
	readonly width: number;
	readonly height: number;
}

const centreX = (box: FlightBox) => box.left + box.width / 2;
const centreY = (box: FlightBox) => box.top + box.height / 2;

export function originFrame(origin: FlightBox, target: FlightBox, radius: number) {
	const sides = Math.max(0, (target.width - origin.width) / 2);
	const ends = Math.max(0, (target.height - origin.height) / 2);
	return {
		translate: `${centreX(origin) - centreX(target)}px ${centreY(origin) - centreY(target)}px`,
		clipPath: `inset(${ends}px ${sides}px round ${radius}px)`
	};
}
