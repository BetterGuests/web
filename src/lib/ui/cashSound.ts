const CLIP_URL = '/sounds/cash-register.mp3';
const VOLUME = 0.7;

let context: AudioContext | null = null;
let clip: Promise<AudioBuffer | null> | null = null;

async function loadClip(audio: AudioContext): Promise<AudioBuffer | null> {
	try {
		const response = await fetch(CLIP_URL);
		if (!response.ok) return null;
		return await audio.decodeAudioData(await response.arrayBuffer());
	} catch {
		return null;
	}
}

export function readyCashSound(): AudioContext | null {
	if (typeof AudioContext === 'undefined') return null;
	context ??= new AudioContext();
	clip ??= loadClip(context);
	void context.resume();
	return context;
}

export async function playCashSound(): Promise<void> {
	const audio = readyCashSound();
	if (!audio) return;
	const buffer = await clip;
	if (!buffer) {
		clip = null;
		return;
	}
	const source = audio.createBufferSource();
	const level = audio.createGain();
	source.buffer = buffer;
	level.gain.value = VOLUME;
	source.connect(level).connect(audio.destination);
	source.start();
}
