const REGISTER_NOTES = [1318.51, 1975.53] as const;
const NOTE_GAP_SECONDS = 0.09;
const NOTE_SECONDS = 0.7;
const COIN_COUNT = 14;
const COIN_SPREAD_SECONDS = 1.4;
const COIN_SECONDS = 0.12;
const COIN_LOW_HZ = 2400;
const COIN_RANGE_HZ = 2200;
const NOTE_VOLUME = 0.12;
const COIN_VOLUME = 0.035;
const SILENT = 0.0001;

let context: AudioContext | null = null;

function ring(audio: AudioContext, hertz: number, at: number, seconds: number, volume: number) {
	const tone = audio.createOscillator();
	const level = audio.createGain();
	tone.type = 'triangle';
	tone.frequency.value = hertz;
	level.gain.setValueAtTime(volume, at);
	level.gain.exponentialRampToValueAtTime(SILENT, at + seconds);
	tone.connect(level).connect(audio.destination);
	tone.start(at);
	tone.stop(at + seconds);
}

export function playCashSound(): void {
	if (typeof AudioContext === 'undefined') return;
	context ??= new AudioContext();
	void context.resume();
	const start = context.currentTime;
	for (const [index, hertz] of REGISTER_NOTES.entries()) {
		ring(context, hertz, start + index * NOTE_GAP_SECONDS, NOTE_SECONDS, NOTE_VOLUME);
	}
	for (let coin = 0; coin < COIN_COUNT; coin += 1) {
		const delay = NOTE_GAP_SECONDS * 2 + (coin / COIN_COUNT) * COIN_SPREAD_SECONDS;
		const hertz = COIN_LOW_HZ + Math.random() * COIN_RANGE_HZ;
		ring(context, hertz, start + delay, COIN_SECONDS, COIN_VOLUME);
	}
}
