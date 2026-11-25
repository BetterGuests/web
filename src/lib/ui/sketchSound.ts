const SKETCH_URL = '/sounds/pencil-sketch.mp3';
const SKETCH_VOLUME = 0.22;
const SKETCH_LOWPASS_HZ = 3200;
const FADE_IN_SECONDS = 0.12;
const FADE_OUT_SECONDS = 0.35;
const UNLOCK_EVENTS = ['pointerdown', 'keydown'] as const;

let context: AudioContext | null = null;
let clip: Promise<AudioBuffer | null> | null = null;
let played = false;

async function loadClip(audio: AudioContext): Promise<AudioBuffer | null> {
	try {
		const response = await fetch(SKETCH_URL);
		if (!response.ok) return null;
		return await audio.decodeAudioData(await response.arrayBuffer());
	} catch {
		return null;
	}
}

function unlock(): void {
	context ??= new AudioContext();
	clip ??= loadClip(context);
	if (context.state === 'suspended') void context.resume();
}

export function armSketchSound(): () => void {
	unlock();
	for (const type of UNLOCK_EVENTS) window.addEventListener(type, unlock, { passive: true });
	return () => {
		for (const type of UNLOCK_EVENTS) window.removeEventListener(type, unlock);
	};
}

export async function playSketchSound(rate = 1): Promise<void> {
	if (played || context?.state !== 'running') return;
	played = true;
	const buffer = await clip;
	if (!buffer) {
		played = false;
		clip = null;
		return;
	}
	const source = context.createBufferSource();
	const filter = context.createBiquadFilter();
	const gain = context.createGain();
	source.buffer = buffer;
	source.playbackRate.value = rate;
	filter.type = 'lowpass';
	filter.frequency.value = SKETCH_LOWPASS_HZ;
	const startsAt = context.currentTime;
	const endsAt = startsAt + buffer.duration / rate;
	gain.gain.setValueAtTime(0, startsAt);
	gain.gain.linearRampToValueAtTime(SKETCH_VOLUME, startsAt + FADE_IN_SECONDS);
	gain.gain.setValueAtTime(SKETCH_VOLUME, endsAt - FADE_OUT_SECONDS);
	gain.gain.linearRampToValueAtTime(0, endsAt);
	source.connect(filter).connect(gain).connect(context.destination);
	source.start(startsAt);
}
