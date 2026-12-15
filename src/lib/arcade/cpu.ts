import { emptyPad, type Fight, type Fighter, type Pad } from './rules.ts';
import { stageAt } from './stages.ts';

function pickFoe(fight: Fight, me: Fighter): Fighter | undefined {
	const gap = (f: Fighter) => Math.abs(f.x - me.x) + Math.abs(f.y - me.y) + (f.out > 0 ? 1000 : 0);
	return fight.fighters.filter((f) => f !== me && f.lives > 0).sort((a, b) => gap(a) - gap(b))[0];
}

export function createCpu(index: number, skill: number, random: () => number = Math.random) {
	let held = emptyPad();
	let wait = 0;

	return (fight: Fight): Pad => {
		const me = fight.fighters[index];
		if (!me) return held;
		const foe = pickFoe(fight, me);
		held.jump = held.attack = held.special = false;
		if (me.heldBy >= 0) {
			held = emptyPad();
			held.jump = fight.tick % Math.round(18 - skill * 12) === 0;
			return held;
		}
		if (me.holding >= 0) {
			held = emptyPad();
			held.attack = fight.tick % 24 === 0;
			return held;
		}

		const { half } = stageAt(fight.stage);
		const offStage = Math.abs(me.x) > half;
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
		if (!foe || foe.out > 0) {
			if (Math.abs(me.x) > 30) held[me.x > 0 ? 'left' : 'right'] = true;
			return held;
		}

		const orb = fight.orb;
		const chase = orb && Math.abs(foe.x - me.x) > 40;
		const goal = chase ? { x: orb.x, y: orb.y + 20 } : foe;
		const dx = goal.x - me.x;
		const dy = goal.y - me.y;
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
			const trick = random();
			if (trick < skill * 0.12) {
				held[toward] = true;
				held.special = true;
				return held;
			}
			if (trick < skill * 0.22) {
				held.down = true;
				held.special = true;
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
			if (me.face === (dx > 0 ? 1 : -1)) held.special = true;
			else held[toward] = true;
		} else {
			const edgeAhead = Math.abs(me.x + (dx > 0 ? 34 : -34)) > half;
			if (!edgeAhead || Math.abs(goal.x) < half) held[toward] = true;
			held.jump = dy < -24 || random() < 0.12;
		}
		return held;
	};
}
