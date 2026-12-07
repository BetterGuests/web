import { emptyPad, ISLAND_HALF, type Fight, type Pad } from './rules.ts';

/** The computer player. Skill runs from 0 (first-timer) to 1 (tough). */
export function createCpu(index: 0 | 1, skill: number, random: () => number = Math.random) {
	let held = emptyPad();
	let wait = 0;

	return (fight: Fight): Pad => {
		const me = fight.fighters[index];
		const foe = fight.fighters[index === 0 ? 1 : 0];
		// Buttons are tapped for a single tick; directions are held until the next decision.
		held.jump = held.attack = held.special = false;

		const offStage = Math.abs(me.x) > ISLAND_HALF;
		if (offStage && !me.grounded) {
			held = emptyPad();
			wait = 0;
			held[me.x > 0 ? 'left' : 'right'] = true;
			if (me.ledge > 0) return held;
			if (me.vy > 0.5 && me.y > -24 && me.stun === 0) {
				if (me.airJump) held.jump = fight.tick % 2 === 0;
				else if (me.y > 14) {
					held.up = true;
					held.special = fight.tick % 2 === 0;
				}
			}
			return held;
		}

		if (wait-- > 0) return held;
		wait = Math.round((1 - skill) * 22 + 5 + random() * 8);
		held = emptyPad();
		if (foe.out > 0 || foe.lives <= 0) {
			if (Math.abs(me.x) > 30) held[me.x > 0 ? 'left' : 'right'] = true;
			return held;
		}

		const dx = foe.x - me.x;
		const dy = foe.y - me.y;
		const toward = dx > 0 ? 'right' : 'left';
		const far = Math.abs(dx);
		const bold = random() < 0.35 + skill * 0.6;

		if (far < 30 && foe.move && foe.moveTick < 8 && me.y === 0 && random() < skill * 0.6) {
			held.down = true;
			wait = 14;
		} else if (far < 34 && Math.abs(dy) < 26) {
			if (!bold) {
				if (random() < 0.4) held[dx > 0 ? 'left' : 'right'] = true;
				return held;
			}
			const finish = foe.damage > 60 ? 0.75 : 0.4;
			if (me.grounded ? random() < finish : true) held[toward] = true;
			held.attack = true;
		} else if (far < 26 && dy <= -26 && dy > -80) {
			if (me.grounded && (dy < -44 || random() < 0.4)) {
				held[toward] = true;
				held.jump = true;
			} else {
				held.up = true;
				held.attack = bold;
			}
		} else if (far < 20 && dy > 22) {
			held.down = true;
			held.attack = bold && !me.grounded;
		} else if (far > 75 && Math.abs(dy) < 30 && random() < 0.25 + skill * 0.25) {
			held[toward] = true;
			held.special = true;
		} else {
			const edgeAhead = Math.abs(me.x + (dx > 0 ? 34 : -34)) > ISLAND_HALF;
			if (!edgeAhead || Math.abs(foe.x) < ISLAND_HALF) held[toward] = true;
			held.jump = dy < -24 || random() < 0.12;
		}
		return held;
	};
}
