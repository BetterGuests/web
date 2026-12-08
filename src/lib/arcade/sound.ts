import type * as Zzfx from 'zzfx';

export type SoundName =
	| 'pick'
	| 'move'
	| 'jump'
	| 'swing'
	| 'throw'
	| 'rise'
	| 'hit'
	| 'smash'
	| 'block'
	| 'out'
	| 'win'
	| 'pound'
	| 'orb'
	| 'crack'
	| 'power'
	| 'gulp'
	| 'spit';

const SOUNDS: Readonly<Record<SoundName, (number | undefined)[]>> = {
	move: [0.5, 0, 440, 0, 0.02, 0.03, 1],
	pick: [0.8, 0, 523, 0, 0.06, 0.12, 1, 1, 0, 0, 262, 0.06],
	jump: [0.4, 0.05, 260, 0, 0.03, 0.08, 1, 1, 9],
	swing: [0.3, 0.1, 320, 0.01, 0.02, 0.05, 4, 1, -8],
	throw: [0.5, 0.05, 620, 0, 0.03, 0.08, 1, 1, -12],
	rise: [0.6, 0.05, 180, 0.01, 0.12, 0.16, 2, 1, 8],
	hit: [1, 0.1, 190, 0, 0.02, 0.1, 4, 1.5, -4, 0, 0, 0, 0, 0.6],
	smash: [1.6, 0.1, 110, 0, 0.06, 0.28, 4, 2, -1.5, 0, 0, 0, 0, 1.2, 0, 0.2],
	pound: [1.8, 0.05, 90, 0, 0.05, 0.3, 4, 2, -3, 0, 0, 0, 0, 1],
	orb: [0.7, 0, 660, 0.05, 0.15, 0.3, 0, 1, 0, 0, 330, 0.08],
	crack: [0.8, 0.1, 780, 0, 0.02, 0.1, 1, 1, -10],
	power: [1.4, 0, 330, 0.02, 0.25, 0.4, 1, 1, 4, 0, 165, 0.08],
	gulp: [1, 0.05, 140, 0.02, 0.08, 0.15, 0, 1, 14],
	spit: [1.2, 0.05, 420, 0, 0.04, 0.18, 4, 1, -14],
	block: [0.6, 0.05, 900, 0, 0.01, 0.06, 1, 1, -20],
	out: [2, 0.05, 70, 0.01, 0.2, 0.6, 4, 2, -0.5, 0, 0, 0, 0, 1.5, 0, 0.4],
	win: [1, 0, 392, 0.01, 0.2, 0.4, 1, 1, 0, 0, 196, 0.1, 0.1]
};

const BASS = [0, 0, 12, 0, 0, 12, 0, 10, -4, -4, 8, -4, -2, -2, 10, -2];
const LEAD_A = [12, null, 15, 12, null, 19, 17, 15, 12, null, 15, 20, 19, null, 17, 14];
const LEAD_B = [24, 22, 19, null, 15, 17, 19, null, 20, 19, 15, null, 14, 17, 22, null];

const A2 = 110;
const pitch = (semitones: number) => A2 * 2 ** (semitones / 12);

export function createSound() {
	let library: typeof Zzfx | null = null;
	let loading: Promise<void> | null = null;
	let closed = false;
	let muted = false;
	let beat = 0;

	function note(semitones: number, shape: OscillatorType, volume: number, seconds: number): void {
		if (!library) return;
		const audio = library.ZZFX.audioContext;
		const tone = audio.createOscillator();
		const gain = audio.createGain();
		tone.type = shape;
		tone.frequency.value = pitch(semitones);
		gain.gain.setValueAtTime(volume, audio.currentTime);
		gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + seconds);
		tone.connect(gain).connect(audio.destination);
		tone.start();
		tone.stop(audio.currentTime + seconds);
	}

	/** Fetched ahead of time, so the first press doesn't have to wait for it. */
	function load(): Promise<void> {
		loading ??= import('zzfx').then(
			(loaded) => {
				if (closed) return;
				library = loaded;
				library.ZZFX.volume = 0.16;
			},
			() => {
				loading = null;
			}
		);
		return loading;
	}

	const ready = () => !muted && library?.ZZFX.audioContext.state === 'running';

	return {
		load,
		/** Browsers only allow sound after a click or key press. */
		async wake(): Promise<void> {
			await load();
			if (closed || !library || library.ZZFX.audioContext.state === 'running') return;
			await library.ZZFX.audioContext.resume();
		},
		play(name: SoundName): void {
			if (ready()) library?.zzfx(...SOUNDS[name]);
		},
		music(): void {
			const step = beat % 16;
			const lead = (Math.floor(beat / 32) % 2 === 0 ? LEAD_A : LEAD_B)[step];
			beat++;
			if (!ready()) return;
			note(BASS[step] ?? 0, 'triangle', 0.07, 0.16);
			if (lead !== null && lead !== undefined) note(lead + 12, 'square', 0.012, 0.14);
		},
		setMuted(value: boolean): void {
			muted = value;
		},
		close(): void {
			closed = true;
			void library?.ZZFX.audioContext.suspend();
		}
	};
}

export type Sound = ReturnType<typeof createSound>;
