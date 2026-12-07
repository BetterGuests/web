import type { FighterId } from './rules.ts';

/** Pixel art as text: one letter per pixel, looked up in the colours beside it. */
export interface Picture {
	rows: readonly string[];
	colors: Readonly<Record<string, string>>;
}

export interface Look {
	name: string;
	head: Picture;
	weapon: Picture;
	shot: Picture;
	fur: string;
	shade: string;
	belly: string;
	bellyShade: string;
	paw: string;
	/** Half the width of the body. */
	girth: number;
	limb: number;
	neck: number;
	tail: 'otter' | 'paddle' | 'rings' | 'plume' | 'nub' | 'none';
}

export const LOOKS: Readonly<Record<FighterId, Look>> = {
	otter: {
		name: 'OTTER',
		head: {
			rows: [
				'......BB..........',
				'.......BBB........',
				'........BBB.......',
				'.......BBBB.......',
				'.....bBBBBBBB.....',
				'.DD.bbBBBBBBBB.DD.',
				'DRRDbBBBBBBBBBDRRD',
				'DRDBKWBBBBBBKWBDRD',
				'.DBBKKBBBBBBKKBBD.',
				'..BBKKBNNNNBKKBB..',
				'..BCCCCCNNCCCCCB..',
				'..CCCCCCMMCCCCCC..',
				'..CCMCCMMMMCCMCC..',
				'..CCCMMTTTTMMCCC..',
				'...SCCCMTTMCCCS...',
				'....SSCCMMCCSS....',
				'......SSSSSS......'
			],
			colors: {
				B: '#fa7a1e',
				b: '#ffa04d',
				D: '#d2560f',
				R: '#8a4a35',
				W: '#ffffff',
				K: '#2a1418',
				N: '#5a2c26',
				C: '#ffdfb3',
				S: '#eab98a',
				M: '#4a1f22',
				T: '#f2808a'
			}
		},
		weapon: {
			rows: [
				'.............RR.....',
				'.........R...RR.....',
				'........RRR..RR.....',
				'.......RRrRR.RR.....',
				'......RRrRrRRRR.....',
				'.....RRrRRRrRRR.....',
				'....RRRRRRRRRRRR....',
				'...RRWWWWWWWWWRRR...',
				'..RRWWWWWWWWWWWRRR..',
				'....WBBWWWWWBBWW....',
				'....WBBWddWWBBWW....',
				'....WWWWddWWWWWW....',
				'..GGWWWWddWWWWWWGG..',
				'.GGgGWWWddWWWWWGgGG.',
				'.tttttttttttttttttt.'
			],
			colors: {
				R: '#e8562e',
				r: '#b03a20',
				W: '#ffedcf',
				B: '#6fc0ea',
				d: '#8f4f2c',
				G: '#58a03a',
				g: '#37702c',
				t: '#b98558'
			}
		},
		shot: {
			rows: [
				'....O.O....',
				'..OOOOOOO..',
				'.OOOOOOOOO.',
				'.OOOOOOOWO.',
				'OOOOOOOWWOO',
				'.OWOOOWWOO.',
				'OOWWOWWOOOO',
				'.OOWWWOOOO.',
				'.OOOWOOOOO.',
				'..OOOOOOO..',
				'....O.O....'
			],
			colors: { O: '#f55d0a', W: '#ffffff' }
		},
		fur: '#fa7a1e',
		shade: '#d2560f',
		belly: '#ffdfb3',
		bellyShade: '#eab98a',
		paw: '#6b3a2e',
		girth: 7,
		limb: 2.2,
		neck: 6,
		tail: 'otter'
	},
	beaver: {
		name: 'BEAVER',
		head: {
			rows: [
				'......yYYYYY......',
				'....yYYYwYYYYY....',
				'...yYYYYwYYYYYY...',
				'...YYYYYwYYYYYY...',
				'..oooooooooooooooo',
				'.DDBBBBBBBBBBBBB..',
				'.DBBBBWKBBBBWKBB..',
				'.DBBBBKKBNNNKKBB..',
				'..DBBLLLLNNNLLLLL.',
				'..DBLLLLLLKLLLLLL.',
				'..DDLLLKKKKKKKLL..',
				'...DDLLLLWWgWWLL..',
				'....DDDLLWWgWW....',
				'.........WWgWW....'
			],
			colors: {
				Y: '#ffc62e',
				y: '#ffe68a',
				w: '#fff3c4',
				o: '#d98a12',
				B: '#7d5238',
				D: '#4d2f2a',
				L: '#c49a6c',
				K: '#1c1226',
				W: '#ffffff',
				N: '#2c1c2c',
				g: '#b8b4c8'
			}
		},
		weapon: {
			rows: [
				'.......WWWWWWWWWl.',
				'wwwwwwwWwWWWWwWWll',
				'bbbbbbbwwwwWwwwwll',
				'.......bbbbbbbbbl.',
				'........bbbbbbbb..'
			],
			colors: { W: '#c98a52', w: '#a3673a', b: '#6e4028', l: '#f2d19c' }
		},
		shot: {
			rows: ['.WWWWWWl.', 'WWwWWWlLl', 'wwwwWwlLl', 'bbwwwwlLl', '.bbbbbbl.'],
			colors: { W: '#c98a52', w: '#a3673a', b: '#6e4028', l: '#f2d19c', L: '#c99a62' }
		},
		fur: '#7d5238',
		shade: '#4d2f2a',
		belly: '#c49a6c',
		bellyShade: '#99714f',
		paw: '#3f2828',
		girth: 7.4,
		limb: 2.5,
		neck: 0,
		tail: 'paddle'
	},
	raccoon: {
		name: 'RACCOON',
		head: {
			rows: [
				'.GG.........GG....',
				'GGDG.......GDGG...',
				'GDDGGgggggGGDDG...',
				'GGGGgGGGGGGgGGG...',
				'.GGGGGGKGGGGGGGG..',
				'.GGLLLLKLLLLLLLG..',
				'GGLKKKKKKLKKKKKLL.',
				'GLKKKWKKKLKKWKKKL.',
				'LLKKKKKKLLLKKKKLLL',
				'GLLKKKKLLLLLKKLNNL',
				'.GLLLLLLLLLLLLLNN.',
				'..GGLLLLLMMMMMML..',
				'....GGLLLLLLLL....'
			],
			colors: {
				G: '#7c8099',
				g: '#a3a8bd',
				D: '#3b3a52',
				L: '#eceaf2',
				K: '#26213a',
				W: '#ffffff',
				N: '#15101f',
				M: '#4a4560'
			}
		},
		weapon: {
			rows: [
				'......SSSSS...',
				'....SSsssssSS.',
				'...SssSSSSSssS',
				'...SsSSwwSSSsS',
				'bbbSsSwDDDSSsS',
				'bbbSsSSDDDSSsS',
				'...SsSSSSSSSsS',
				'...dssSSSSSssd',
				'....ddsssssdd.',
				'......ddddd...'
			],
			colors: { S: '#b9c3d6', s: '#8893ab', d: '#5c6480', w: '#ffffff', D: '#3b3a52', b: '#5c6480' }
		},
		shot: {
			rows: ['.SSSSS.', 'RRRRRRR', 'RWRRRRr', 'RWWWWRr', 'RWRRRRr', 'RRRRRrr', '.sssss.'],
			colors: { S: '#dfe6f2', s: '#8893ab', R: '#e23d4f', r: '#9c2140', W: '#ffffff' }
		},
		fur: '#7c8099',
		shade: '#4d4f69',
		belly: '#d9d8e4',
		bellyShade: '#a9a9bf',
		paw: '#26213a',
		girth: 6.2,
		limb: 2.2,
		neck: 0,
		tail: 'rings'
	},
	flamingo: {
		name: 'FLAMINGO',
		head: {
			rows: [
				'....hP.P..........',
				'...hhPPPP.........',
				'..hPPPPPPPP.......',
				'.hPPPPPPPPPP......',
				'.PPKKKKKKKKKK.....',
				'.PPPKCcKKCcKK.....',
				'.pPPKccKKccKYY....',
				'.pPPPKKPPKKYYYYY..',
				'..ppPPPPPPYYYYYYY.',
				'...pppPPP.YYYYKKKK',
				'....ppp.....KKKKK.',
				'.............KKK..'
			],
			colors: {
				P: '#ff7fb0',
				h: '#ffb8d4',
				p: '#d44a86',
				K: '#1c1226',
				C: '#c8fbff',
				c: '#35c4dd',
				Y: '#ffdf9a'
			}
		},
		weapon: {
			rows: [
				'.LLLLLLLLLLLLLLLLLL.',
				'CCCCCCCCCCCCCCCCCCCC',
				'CCCCCCCCCCCCCCCCCCCD',
				'cccccccccccccccccccD',
				'.cccccccccccccccccc.'
			],
			colors: { L: '#b4fff0', C: '#34d9c0', c: '#148f96', D: '#0c4a5c' }
		},
		shot: {
			rows: [
				'...WWWRR...',
				'.WWWWRRRRR.',
				'.WWWWRRRRR.',
				'BBWWWRRRYYY',
				'BBBBWRYYYYY',
				'BBBBBWYYYYY',
				'BBBBWRWYYYY',
				'BBWWRRRWWYY',
				'.WWRRRRWWW.',
				'.WRRRRRWWW.',
				'...RRRWW...'
			],
			colors: { W: '#ffffff', R: '#f2455c', B: '#3d7cf2', Y: '#ffd23e' }
		},
		fur: '#ff7fb0',
		shade: '#d44a86',
		belly: '#ffb8d4',
		bellyShade: '#f090b8',
		paw: '#e8923a',
		girth: 6.4,
		limb: 1.5,
		neck: 7,
		tail: 'plume'
	},
	bear: {
		name: 'BEAR',
		head: {
			rows: [
				'.DDD........DDD...',
				'DBRBDbbbBBBDBRBD..',
				'DBBbbBBBBBBBBBBD..',
				'.BBBBBBBBBBBBBB...',
				'.BBBBWKBBBBWKBB...',
				'.BBBBKKBBBBKKBB...',
				'DBBBBBLLLLLLBBBB..',
				'DBBBBLLNNNNLLBBB..',
				'DBBBBLLNNNNLLBBB..',
				'.DBBBLLLNNLLLBB...',
				'.DDBBLMLMMLMLBB...',
				'..DDBLLMMMMLLB....',
				'...DDDLLLLLLB.....'
			],
			colors: {
				B: '#c98f4e',
				b: '#e6b477',
				D: '#8a5a30',
				R: '#e08a70',
				L: '#f2dcae',
				N: '#2c1c2c',
				K: '#1c1226',
				W: '#ffffff',
				M: '#54243a'
			}
		},
		weapon: {
			rows: [
				'WW...........SSSSS..',
				'WWW...SSSSSSSSSSSSS.',
				'.WWWSSSSsSSsSSSSKSSS',
				'.WWPPPPPPPPPPPPPPPPP',
				'WWW..PPPPPPPPPPPPPP.',
				'WW......ppppppp.....'
			],
			colors: { W: '#c9566a', S: '#8fb3cf', s: '#6b8cab', P: '#ff9c8a', p: '#d96f6a', K: '#1c1226' }
		},
		shot: {
			rows: ['.YYYYY.', 'bbbbbbb', 'OYOOOOO', 'OYOWWOO', 'OOOWWOO', 'OOOOOOo', '.ooooo.'],
			colors: { Y: '#ffe68a', b: '#8f4f2c', O: '#ffb52e', o: '#d98a12', W: '#ffffff' }
		},
		fur: '#c98f4e',
		shade: '#8a5a30',
		belly: '#f2dcae',
		bellyShade: '#d6b27e',
		paw: '#5c3a26',
		girth: 8,
		limb: 2.9,
		neck: 0,
		tail: 'nub'
	},
	frog: {
		name: 'FROG',
		head: {
			rows: [
				'..GGGG.....GGGG..',
				'.GWWWWG...GWWWWG.',
				'.GWKKWGGGGGWKKWG.',
				'.GWKKWGGGGGWKKWG.',
				'.GGWWGGGGGGGWWGG.',
				'gGGGGGGGGGGGGGGGG',
				'GGGGGGGdGGdGGGGGG',
				'GMGGGGGGGGGGGGGMG',
				'GLMMMMMMMMMMMMMLG',
				'.LLLLLLLLLLLLLLL.',
				'..dLLLLLLLLLLLd..',
				'....ddddddddd....'
			],
			colors: {
				G: '#5cc04a',
				g: '#8fe070',
				d: '#2f8040',
				W: '#ffffff',
				K: '#1c1226',
				M: '#1f4d33',
				L: '#e4f5a6'
			}
		},
		weapon: {
			rows: [
				'.........YYYYYYYYY.',
				'wwwwwwwwYYYYYYYYYYY',
				'bbbbbbbbOOOOOOOOOOO',
				'.........OOOOOOOOO.'
			],
			colors: { Y: '#ffd23e', O: '#d98a12', w: '#c98a52', b: '#8a5530' }
		},
		shot: {
			rows: ['..CCC..', '.CWCCC.', 'CWWCCCC', 'CWCCCCc', 'CCCCCcc', '.CCccc.', '..ccc..'],
			colors: { C: '#7fd6ff', c: '#3d8bd9', W: '#ffffff' }
		},
		fur: '#5cc04a',
		shade: '#2f8040',
		belly: '#e4f5a6',
		bellyShade: '#b4d978',
		paw: '#2f8040',
		girth: 6.2,
		limb: 2,
		neck: 0,
		tail: 'none'
	},
	goose: {
		name: 'GOOSE',
		head: {
			rows: [
				'...WWWWWW.........',
				'..WWWWWWWWW.......',
				'.WWWWWWWWWWW......',
				'.WWWKKWWWWKK......',
				'.wWWWKKWWKKWO.....',
				'.wWWWKKWWKKOOOO...',
				'.wWWWWWWWWOOOOOOO.',
				'..wWWWWWWWoooooo..',
				'..wwWWWWWW.RRR....',
				'...wwwWWW..ooooo..',
				'....www...........'
			],
			colors: { W: '#ffffff', w: '#b9c3d6', K: '#1c1226', O: '#ff9a2e', o: '#d96f12', R: '#c9304a' }
		},
		weapon: {
			rows: [
				'.....OOOOOOOOOOOO',
				'.bbbOOoOOOOOOOoOO',
				'.b..OOoOOOOOOOoOO',
				'bb..OOoOOyyOOOoOO',
				'bb..OOoOOyyOOOoOO',
				'.b..OOoOOOOOOOoOO',
				'.bbbOOoOOOOOOOoOO',
				'.....dddddddddddd'
			],
			colors: { O: '#3d7cb8', o: '#f2d19c', d: '#24507d', b: '#d8c9b0', y: '#ffd23e' }
		},
		shot: {
			rows: ['..WWW..', '.WWWWW.', '.WWWWW.', 'WWWWWWw', 'WWWWWww', '.WWwww.', '..www..'],
			colors: { W: '#fff8e6', w: '#d9c49c' }
		},
		fur: '#f4f4fa',
		shade: '#a9b4cc',
		belly: '#ffffff',
		bellyShade: '#d5dcea',
		paw: '#ff8a1f',
		girth: 6.8,
		limb: 1.6,
		neck: 8,
		tail: 'plume'
	},
	moose: {
		name: 'MOOSE',
		head: {
			rows: [
				'AA.A.A..............A.A.AA',
				'AAAAAA..............AAAAAA',
				'aAAAAAA............AAAAAAa',
				'.aAAAAAA..........AAAAAAa.',
				'..aaAAAAA.bbBBBB.AAAAAaa..',
				'.....aaAAbBBBBBBBAAaa.....',
				'....DDD.BBBBBBBBBB.DDD....',
				'.....DDBBWKBBBBWKBBDD.....',
				'.......BBKKBBBBKKBB.......',
				'.......BBBBBBBBBBBB.......',
				'......BBLLLLLLLLLLBB......',
				'......BLLLLLLLLLLLLB......',
				'......LLLNNLLLLNNLLL......',
				'......LLLNNLLLLNNLLL......',
				'......lLLLLLLLLLLLLl......',
				'.......lLMMMMMMMMLl.......',
				'........llllllllll........'
			],
			colors: {
				A: '#f0cf96',
				a: '#b98a52',
				B: '#6a4a52',
				b: '#8c6a70',
				D: '#45303c',
				W: '#ffffff',
				K: '#1c1226',
				L: '#b08a84',
				l: '#86625f',
				N: '#33202c',
				M: '#45203a'
			}
		},
		weapon: {
			rows: [
				'.......RRRRR..',
				'......RRRRRRR.',
				'.....RRRRRRRRR',
				'.....RRRRRRRRR',
				'sssssRWWWWWWWR',
				'SSSSSRWWWWWWWR',
				'.....RRRRRRRRR',
				'.....RRRRRRRRR',
				'......rrrrrrr.',
				'.......rrrrr..'
			],
			colors: { R: '#e23d4f', r: '#9c2140', W: '#ffffff', s: '#dfe6f2', S: '#8893ab' }
		},
		shot: {
			rows: ['..bBb..', '.BbBbB.', 'bBbBbBb', 'BbBbBbB', 'bBbBbBb', '.BbBbB.', '..bBb..'],
			colors: { B: '#b9814e', b: '#6e4028' }
		},
		fur: '#6a4a52',
		shade: '#45303c',
		belly: '#8c6a70',
		bellyShade: '#775660',
		paw: '#2c1c28',
		girth: 7.2,
		limb: 2.3,
		neck: 0,
		tail: 'nub'
	}
};

/** Second-player and final-boss colours. */
export function shadowed(color: string): string {
	const value = Number.parseInt(color.slice(1), 16);
	const light = ((value >> 16) * 0.35 + ((value >> 8) & 255) * 0.5 + (value & 255) * 0.15) / 255;
	const part = (low: number, high: number) =>
		Math.round(low + (high - low) * light)
			.toString(16)
			.padStart(2, '0');
	return `#${part(22, 190)}${part(14, 205)}${part(62, 255)}`;
}
