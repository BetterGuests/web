import QRCode from 'qrcode';

const QUIET_ZONE_MODULES = 2;
const INK = '#171310';
const PAPER = '#ffffff';

export function qrSvg(text: string): Promise<string> {
	return QRCode.toString(text, {
		type: 'svg',
		margin: QUIET_ZONE_MODULES,
		errorCorrectionLevel: 'M',
		color: { dark: INK, light: PAPER }
	});
}
