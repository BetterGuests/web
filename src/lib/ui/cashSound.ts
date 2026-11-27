interface Strike {
	readonly at: number;
	readonly seconds: number;
	readonly volume: number;
}

const DRAWER_CLACKS: readonly Strike[] = [
	{ at: 0, seconds: 0.07, volume: 0.35 },
	{ at: 0.085, seconds: 0.09, volume: 0.5 }
];
const CLACK_HZ = 1800;
const BELL_STRIKES: readonly Strike[] = [
	{ at: 0.2, seconds: 0.5, volume: 0.16 },
	{ at: 0.28, seconds: 1.4, volume: 0.22 }
];
const BELL_PARTIALS = [
	{ hertz: 2093, share: 1, length: 1 },
	{ hertz: 2637, share: 0.7, length: 0.9 },
	{ hertz: 4186, share: 0.4, length: 0.6 },
	{ hertz: 5588, share: 0.2, length: 0.4 }
];
const COIN_COUNT = 16;
const COIN_START_SECONDS = 0.45;
const COIN_SPREAD_SECONDS = 1.6;
const COIN_SECONDS = 0.1;
const COIN_LOW_HZ = 3200;
const COIN_RANGE_HZ = 2600;
const COIN_VOLUME = 0.03;
const ATTACK_SECONDS = 0.004;
const SILENT = 0.0001;

let context: AudioContext | null = null;

function envelope(audio: AudioContext, { at, seconds, volume }: Strike): GainNode {
	const level = audio.createGain();
	level.gain.setValueAtTime(SILENT, at);
	level.gain.exponentialRampToValueAtTime(volume, at + ATTACK_SECONDS);
	level.gain.exponentialRampToValueAtTime(SILENT, at + seconds);
	level.connect(audio.destination);
	return level;
}

function ring(audio: AudioContext, hertz: number, strike: Strike) {
	const tone = audio.createOscillator();
	tone.frequency.value = hertz;
	tone.connect(envelope(audio, strike));
	tone.start(strike.at);
	tone.stop(strike.at + strike.seconds);
}

function clack(audio: AudioContext, strike: Strike) {
	const length = Math.ceil(audio.sampleRate * strike.seconds);
	const buffer = audio.createBuffer(1, length, audio.sampleRate);
	const samples = buffer.getChannelData(0);
	for (let index = 0; index < length; index += 1) samples[index] = Math.random() * 2 - 1;
	const noise = audio.createBufferSource();
	noise.buffer = buffer;
	const body = audio.createBiquadFilter();
	body.type = 'bandpass';
	body.frequency.value = CLACK_HZ;
	noise.connect(body).connect(envelope(audio, strike));
	noise.start(strike.at);
}

export function readyCashSound(): AudioContext | null {
	if (typeof AudioContext === 'undefined') return null;
	context ??= new AudioContext();
	void context.resume();
	return context;
}

export function playCashSound(): void {
	const audio = readyCashSound();
	if (!audio) return;
	const start = audio.currentTime;
	const later = (strike: Strike) => ({ ...strike, at: start + strike.at });
	for (const strike of DRAWER_CLACKS) clack(audio, later(strike));
	for (const strike of BELL_STRIKES) {
		for (const partial of BELL_PARTIALS) {
			ring(audio, partial.hertz, {
				at: start + strike.at,
				seconds: strike.seconds * partial.length,
				volume: strike.volume * partial.share
			});
		}
	}
	for (let coin = 0; coin < COIN_COUNT; coin += 1) {
		ring(audio, COIN_LOW_HZ + Math.random() * COIN_RANGE_HZ, {
			at: start + COIN_START_SECONDS + (coin / COIN_COUNT) * COIN_SPREAD_SECONDS,
			seconds: COIN_SECONDS,
			volume: COIN_VOLUME
		});
	}
}
