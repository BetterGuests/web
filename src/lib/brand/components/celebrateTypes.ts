export interface Point {
	readonly x: number;
	readonly y: number;
}

export interface ConfettiOptions {
	readonly origin?: Element | Point;
	readonly count?: number;
	readonly palette?: readonly string[];
}

export interface FireworksOptions {
	readonly shells?: number;
	readonly palette?: readonly string[];
}

export interface MoneyRainOptions {
	readonly bills?: number;
	readonly coins?: number;
}
