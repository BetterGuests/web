import type { Appearance } from '@stripe/stripe-js';

const RADIUS = '16px';

function token(name: string): string {
	return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function matchesDark(hex: string): boolean {
	const value = Number.parseInt(hex.replace('#', ''), 16);
	const channels = [value >> 16, (value >> 8) & 255, value & 255];
	return channels.reduce((sum, channel) => sum + channel, 0) < 3 * 128;
}

export function brandAppearance(): Appearance {
	const ink = token('--bg-ink');
	const inkMuted = token('--bg-ink-2');
	const inkFaint = token('--bg-ink-3');
	const card = token('--bg-card');
	const sunken = token('--bg-sunken');
	const focus = token('--bg-focus');
	const error = token('--bg-error');

	return {
		theme: matchesDark(card) ? 'night' : 'flat',
		variables: {
			fontFamily: 'Geist, system-ui, sans-serif',
			fontSizeBase: '16px',
			colorPrimary: ink,
			colorBackground: sunken,
			colorText: ink,
			colorTextSecondary: inkMuted,
			colorTextPlaceholder: inkFaint,
			colorDanger: error,
			borderRadius: RADIUS,
			spacingUnit: '4px',
			gridRowSpacing: '14px'
		},
		rules: {
			'.Input': {
				backgroundColor: sunken,
				border: 'none',
				borderRadius: RADIUS,
				boxShadow: 'none',
				color: ink,
				fontSize: '16px',
				padding: '20px 16px'
			},
			'.Input:focus': {
				backgroundColor: card,
				boxShadow: `inset 0 0 0 1.5px ${focus}`,
				outline: 'none'
			},
			'.Input--invalid': { backgroundColor: card, boxShadow: `inset 0 0 0 1.5px ${error}` },
			'.Input::placeholder': { color: inkFaint },
			'.Label': { color: inkFaint, fontSize: '12px', marginBottom: '6px' },
			'.Error': { color: error, fontSize: '13px' },
			'.AccordionItem': {
				backgroundColor: sunken,
				border: 'none',
				boxShadow: 'none',
				color: ink
			},
			'.AccordionItem--selected': { backgroundColor: sunken, color: ink },
			'.Block': { backgroundColor: sunken, border: 'none', boxShadow: 'none' },
			'.PickerItem': { backgroundColor: sunken, border: 'none', boxShadow: 'none', color: ink },
			'.Tab': { backgroundColor: sunken, border: 'none', boxShadow: 'none', color: ink }
		}
	};
}
