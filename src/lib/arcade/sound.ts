import type * as Zzfx from 'zzfx';

export type SoundName =
	'pick' | 'move' | 'jump' | 'swing' | 'throw' | 'rise' | 'hit' | 'smash' | 'block' | 'out' | 'win';

/** ZzFX settings: volume, randomness, pitch, attack, sustain, release, shape, curve, slide… */
const SOUNDS: Readonly<Record<SoundName, (number | undefined)[]>> = {
	move: [0.5, 0, 440, 0, 0.02, 0.03, 1],
	pick: [0.8, 0, 523, 0, 0.06, 0.12, 1, 1, 0, 0, 262, 0.06],
	jump: [0.4, 0.05, 260, 0, 0.03, 0.08, 1, 1, 9],
	swing: [0.3, 0.1, 320, 0.01, 0.02, 0.05, 4, 1, -8],
	throw: [0.5, 0.05, 620, 0, 0.03, 0.08, 1, 1, -12],
	rise: [0.6, 0.05, 180, 0.01, 0.12, 0.16, 2, 1, 8],
	hit: [1, 0.1, 190, 0, 0.02, 0.1, 4, 1.5, -4, 0, 0, 0, 0, 0.6],
	smash: [1.6, 0.1, 110, 0, 0.06, 0.28, 4, 2, -1.5, 0, 0, 0, 0, 1.2, 0, 0.2],
	block: [0.6, 0.05, 900, 0, 0.01, 0.06, 1, 1, -20],
	out: [2, 0.05, 70, 0.01, 0.2, 0.6, 4, 2, -0.5, 0, 0, 0, 0, 1.5, 0, 0.4],
	win: [1, 0, 392, 0.01, 0.2, 0.4, 1, 1, 0, 0, 196, 0.1, 0.1]
};

/** An original loop: one entry per eighth note, as semitones from A. null is a rest. */
const BASS = [0, 0, 12, 0, 0, 12, 0, 10, -4, -4, 8, -4, -2, -2, 10, -2];
const LEAD_A = [12, null, 15, 12, null, 19, 17, 15, 12, null, 15, 20, 19, null, 17, 14];
const LEAD_B = [24, 22, 19, null, 15, 17, 19, null, 20, 19, 15, null, 14, 17, 22, null];

const A2 = 110;
const pitch = (semitones: number) => A2 * 2 ** (semitones / 12);

/** Nothing is downloaded or played until the visitor starts a game. */
export function createSound() {
	let library: typeof Zzfx | null = null;
	let loading = false;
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

	const ready = () => !muted && library?.ZZFX.audioContext.state === 'running';

	return {
		/** Call from a key press or tap: browsers only allow sound after one. */
		async wake(): Promise<void> {
			if (library) {
				if (library.ZZFX.audioContext.state !== 'running') await library.ZZFX.audioContext.resume();
				return;
			}
			if (loading) return;
			loading = true;
			try {
				const loaded = await import('zzfx');
				if (closed) return;
				library = loaded;
				library.ZZFX.volume = 0.16;
				await library.ZZFX.audioContext.resume();
			} catch {
				// The game plays fine without sound.
				loading = false;
			}
		},
		play(name: SoundName): void {
			if (ready()) library?.zzfx(...SOUNDS[name]);
		},
		/** Plays the next eighth note of the tune. */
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
