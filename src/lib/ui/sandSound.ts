const SAND_VOLUME = 0.32;
const GRAINS_PER_SECOND = 900;
const GRAIN_MIN_MS = 1.5;
const GRAIN_MAX_MS = 7;
const HISS_LEVEL = 0.12;
const BANDPASS_HZ = 3400;
const BANDPASS_Q = 0.6;
const HIGHPASS_HZ = 700;
const ATTACK_SECONDS = 0.05;
const RELEASE_SECONDS = 0.45;
const UNLOCK_EVENTS = ['pointerdown', 'keydown'] as const;

let context: AudioContext | null = null;
const buffers = new Map<number, AudioBuffer>();

function unlock(): void {
	try {
		context ??= new AudioContext();
	} catch {
		return;
	}
	if (context.state === 'suspended') void context.resume();
}

export function armSandSound(): () => void {
	for (const type of UNLOCK_EVENTS) window.addEventListener(type, unlock, { passive: true });
	return () => {
		for (const type of UNLOCK_EVENTS) window.removeEventListener(type, unlock);
	};
}

function sandBuffer(audio: AudioContext, seconds: number): AudioBuffer {
	const key = Math.round(seconds * 100);
	const cached = buffers.get(key);
	if (cached) return cached;
	const rate = audio.sampleRate;
	const length = Math.ceil(seconds * rate);
	const buffer = audio.createBuffer(1, length, rate);
	const samples = buffer.getChannelData(0);
	for (let index = 0; index < length; index++) {
		samples[index] = (Math.random() * 2 - 1) * HISS_LEVEL;
	}
	const grainCount = Math.round(GRAINS_PER_SECOND * seconds);
	for (let grain = 0; grain < grainCount; grain++) {
		const start = Math.floor(Math.random() * length);
		const span = Math.floor(
			((GRAIN_MIN_MS + Math.random() * (GRAIN_MAX_MS - GRAIN_MIN_MS)) / 1000) * rate
		);
		const loudness = Math.random() ** 2;
		for (let offset = 0; offset < span && start + offset < length; offset++) {
			const shape = Math.sin((Math.PI * offset) / span);
			const at = start + offset;
			samples[at] = (samples[at] ?? 0) + (Math.random() * 2 - 1) * loudness * shape;
		}
	}
	buffers.set(key, buffer);
	return buffer;
}

export function playSandSound(seconds: number): void {
	if (context?.state !== 'running') return;
	const source = context.createBufferSource();
	const highpass = context.createBiquadFilter();
	const bandpass = context.createBiquadFilter();
	const gain = context.createGain();
	source.buffer = sandBuffer(context, seconds);
	highpass.type = 'highpass';
	highpass.frequency.value = HIGHPASS_HZ;
	bandpass.type = 'bandpass';
	bandpass.frequency.value = BANDPASS_HZ;
	bandpass.Q.value = BANDPASS_Q;
	const startsAt = context.currentTime;
	const endsAt = startsAt + seconds;
	gain.gain.setValueAtTime(0, startsAt);
	gain.gain.linearRampToValueAtTime(SAND_VOLUME, startsAt + ATTACK_SECONDS);
	gain.gain.setValueAtTime(
		SAND_VOLUME,
		Math.max(startsAt + ATTACK_SECONDS, endsAt - RELEASE_SECONDS)
	);
	gain.gain.exponentialRampToValueAtTime(0.0001, endsAt);
	bandpass.frequency.setValueAtTime(BANDPASS_HZ, startsAt);
	bandpass.frequency.linearRampToValueAtTime(BANDPASS_HZ * 1.4, endsAt);
	source.connect(highpass).connect(bandpass).connect(gain).connect(context.destination);
	source.start(startsAt);
	source.stop(endsAt);
}
