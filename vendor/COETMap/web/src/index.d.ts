import type { Map as MapLibreMap, PositionAnchor } from 'maplibre-gl';

export interface GlobePalette {
	land?: string;
	water?: string;
	park?: string;
	relief?: Record<string, number>;
	reliefTint?: number;
}

export type Palette = Record<string, string | GlobePalette>;

export interface ReliefSource {
	tiles: string;
	maxzoom: number;
	attribution?: string;
}

export interface Sources {
	tiles: string;
	glyphs: string;
	terrain: string;
	attribution?: string[];
	relief?: ReliefSource;
}

export interface StyleFeatures {
	globe?: boolean;
	terrain?: boolean;
	buildings?: boolean;
	hillshade?: boolean;
	atmosphere?: boolean;
}

export interface Coordinate {
	lat: number;
	lon: number;
}

export interface CameraPosition extends Coordinate {
	zoom: number;
	bearing?: number;
	pitch?: number;
}

export interface Overlay {
	id: string;
	type: 'extrusion' | 'fill' | 'line' | 'circle' | 'image';
	data?: object;
	url?: string;
	coordinates?: [number, number][];
	opacity?: number;
	interactive?: boolean;
	beneath?: 'buildings' | 'roads';
}

export interface MapClick extends Coordinate {
	x: number;
	y: number;
	feature: object | null;
	overlay: string | null;
}

export interface COETMapOptions extends StyleFeatures {
	camera: CameraPosition;
	palette: Palette;
	sources?: Sources;
	interactive?: boolean;
	attribution?: 'collapsed' | 'expanded';
	attributionPosition?: string;
	credits?: string | string[];
	zoomRange?: [number, number];
	pitchRange?: [number, number];
	bounds?: { southWest: Coordinate; northEast: Coordinate };
	overlays?: Overlay[];
	onCameraChange?: (position: CameraPosition) => void;
	onInteraction?: () => void;
	onClick?: (hit: MapClick) => void;
	onLoad?: (map: COETMap) => void;
}

export interface FlightOptions {
	duration?: number;
	altitudeStyle?: 'direct' | 'overviewFirst';
}

export interface InfoColoring {
	area: { center: Coordinate; spanMeters: number };
	values: number[][];
	stops: string[];
	buildings?: boolean;
	roads?: boolean;
}

export interface Stations {
	kind: string;
	color: string;
}

export interface MarkerPlacement extends Coordinate {
	element: HTMLElement;
	anchor?: PositionAnchor;
	offset?: [number, number];
}

export interface PlacedMarker {
	move: (next: Coordinate) => void;
	remove: () => void;
}

export const PALETTE_ROLES: string[];
export const DEFAULT_SOURCES: Sources;

export function buildStyle(palette: Palette, sources?: Sources, features?: StyleFeatures): object;
export function resolveCssPalette(
	host: HTMLElement,
	cssByRole: Record<string, string>
): Record<string, string>;
export function mixRgb(a: string, b: string, t: number): string;

export class COETMap {
	constructor(container: HTMLElement, options: COETMapOptions);
	options: COETMapOptions;
	palette: Palette;
	sources: Sources;
	overlays: Overlay[];
	map: MapLibreMap;
	currentCameraPosition(): CameraPosition;
	jump(position: Partial<CameraPosition>): void;
	fly(
		position: Partial<CameraPosition>,
		options?: FlightOptions,
		done?: (finished: boolean) => void
	): void;
	cancelFlight(): void;
	zoomBy(delta: number): void;
	resetNorth(): void;
	toggleTilt(tilted?: number): void;
	setOverlays(overlays: Overlay[] | null): void;
	setInfoColoring(spec: InfoColoring | null): void;
	setStations(spec: Stations | null): void;
	setPalette(palette: Palette): void;
	addMarker(placement: MarkerPlacement): PlacedMarker;
	project(lat: number, lon: number): { x: number; y: number };
	unproject(x: number, y: number): Coordinate;
	resize(): void;
	destroy(): void;
}

export default COETMap;
