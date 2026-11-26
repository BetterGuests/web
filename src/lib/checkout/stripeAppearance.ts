import type { Appearance } from '@stripe/stripe-js';

const RADIUS = '16px';

function token(name: string): string {
	return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function brandAppearance(): Appearance {
	const ink = token('--bg-ink');
	const inkMuted = token('--bg-ink-2');
	const inkFaint = token('--bg-ink-3');
	const card = token('--bg-card');
	const sunken = token('--bg-sunken');
	const focus = token('--bg-focus');
	const error = token('--bg-error');
	const hairline = token('--bg-hairline');

	const focusRing = `inset 0 0 0 1.5px ${focus}`;
	const errorRing = `inset 0 0 0 1.5px ${error}`;
	const field = {
		backgroundColor: sunken,
		border: 'none',
		borderRadius: RADIUS,
		boxShadow: 'none',
		color: ink,
		fontSize: '16px',
		padding: '20px 16px'
	};

	return {
		theme: 'flat',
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
			'.Input': field,
			'.Input:focus': { backgroundColor: card, boxShadow: focusRing, outline: 'none' },
			'.Input--invalid': { backgroundColor: card, boxShadow: errorRing },
			'.Input::placeholder': { color: inkFaint },
			'.Label': { color: inkFaint, fontSize: '12px', marginBottom: '6px' },
			'.Error': { color: error, fontSize: '13px' },
			'.Tab': {
				alignItems: 'flex-start',
				justifyContent: 'flex-start',
				backgroundColor: sunken,
				border: '1.5px solid transparent',
				borderRadius: RADIUS,
				boxShadow: 'none',
				color: inkMuted,
				padding: '16px'
			},
			'.Tab:hover': { backgroundColor: sunken, color: ink },
			'.Tab--selected': {
				backgroundColor: card,
				border: `1.5px solid ${focus}`,
				boxShadow: 'none',
				color: ink
			},
			'.TabIcon': { fill: inkMuted },
			'.TabIcon--selected': { fill: ink },
			'.TabLabel': { color: inkMuted },
			'.TabLabel--selected': { color: ink },
			'.AccordionItem': {
				backgroundColor: card,
				border: `1px solid ${hairline}`,
				borderRadius: RADIUS,
				boxShadow: 'none',
				color: ink
			},
			'.AccordionItem--selected': { border: `1.5px solid ${focus}` },
			'.Block': {
				backgroundColor: card,
				border: `1px solid ${hairline}`,
				borderRadius: RADIUS,
				boxShadow: 'none'
			},
			'.Dropdown': {
				backgroundColor: card,
				border: `1px solid ${hairline}`,
				borderRadius: RADIUS,
				boxShadow: 'none'
			},
			'.DropdownItem': { backgroundColor: card, color: ink, padding: '12px 16px' },
			'.DropdownItem--highlight': { backgroundColor: sunken },
			'.PickerItem': { ...field, border: '1.5px solid transparent', boxShadow: 'none' },
			'.PickerItem--selected': {
				backgroundColor: card,
				border: `1.5px solid ${focus}`,
				boxShadow: 'none'
			},
			'.CheckboxInput': { backgroundColor: sunken, borderRadius: '6px' },
			'.CheckboxInput--checked': { backgroundColor: ink }
		}
	};
}
