export const BANK_NAME_MAX = 28;

export interface CardColor {
	id: string;
	label: string;
	from: string;
	to: string;
}

export const CARD_COLORS: CardColor[] = [
	{ id: 'ocean', label: 'Ocean', from: '#1f5fa8', to: '#0b2a55' },
	{ id: 'forest', label: 'Forest', from: '#2f6b3f', to: '#10301b' },
	{ id: 'teal', label: 'Teal', from: '#0f6f6a', to: '#05302e' },
	{ id: 'plum', label: 'Plum', from: '#6d3a8c', to: '#2b1240' },
	{ id: 'crimson', label: 'Crimson', from: '#a62638', to: '#450a14' },
	{ id: 'sunset', label: 'Sunset', from: '#b4491a', to: '#6a1230' },
	{ id: 'gold', label: 'Gold', from: '#8a6414', to: '#46300a' },
	{ id: 'graphite', label: 'Graphite', from: '#4a4a4f', to: '#17171a' }
];

export function cardColor(id: string): CardColor | undefined {
	return CARD_COLORS.find((color) => color.id === id);
}
