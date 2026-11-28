const EMPTY_TERMINAL_SRC = '/payment/terminal-empty.webp';
const SCREEN_SPRITE_SRC = '/payment/terminal-screens.webp';

export interface TerminalArtwork {
	terminal: HTMLImageElement;
	screens: HTMLImageElement;
}

let artwork: Promise<TerminalArtwork> | undefined;

async function loadImage(src: string): Promise<HTMLImageElement> {
	const image = new Image();
	image.src = src;
	await image.decode();
	return image;
}

export function preloadPaymentTerminal(): Promise<TerminalArtwork> {
	artwork ??= Promise.all([loadImage(EMPTY_TERMINAL_SRC), loadImage(SCREEN_SPRITE_SRC)]).then(
		([terminal, screens]) => ({ terminal, screens })
	);
	artwork.catch(() => {
		artwork = undefined;
	});
	return artwork;
}
