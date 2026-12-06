<script lang="ts">
	/**
	 * A band of colour that travels along the bottom edge of its parent, and faintly along the top.
	 * Ported to Svelte from border-beam 1.4.1 (the "line" size, colorful, light theme)
	 * by Jakub Antalik, MIT licence: https://github.com/Jakubantalik/Libraries.dev
	 * Layer opacities are raised from the original so it shows on our search pill. A fainter
	 * copy runs back along the top edge, half a lap behind.
	 *
	 * The parent needs `position: relative`, a 1px border and its own border radius.
	 */
</script>

<span class="beam" aria-hidden="true"><span class="bloom"></span></span>
<span class="beam top" aria-hidden="true"><span class="bloom"></span></span>

<style>
	@property --beam-x {
		syntax: '<number>';
		initial-value: 0;
		inherits: true;
	}

	@property --beam-w {
		syntax: '<number>';
		initial-value: 1;
		inherits: true;
	}

	@property --beam-h {
		syntax: '<number>';
		initial-value: 1;
		inherits: true;
	}

	@property --beam-spike {
		syntax: '<number>';
		initial-value: 1;
		inherits: true;
	}

	@property --beam-spike2 {
		syntax: '<number>';
		initial-value: 1;
		inherits: true;
	}

	@property --beam-edge {
		syntax: '<number>';
		initial-value: 1;
		inherits: true;
	}

	@property --beam-opacity {
		syntax: '<number>';
		initial-value: 0;
		inherits: true;
	}

	.beam {
		--beam-strength: 1;
		--beam-core: 0 0 0;
		--beam-stroke: 0.45;
		--beam-inner: 0.54;
		--beam-bloom: 0.48;
		position: absolute;
		inset: -1px;
		overflow: hidden;
		border-radius: inherit;
		pointer-events: none;
		animation:
			beam-travel 3.1s linear infinite,
			beam-edge-fade 3.1s linear infinite,
			beam-breathe 4s ease-in-out infinite,
			beam-spike 4.1s ease-in-out infinite,
			beam-spike2 5.3s ease-in-out infinite,
			beam-fade-in 0.6s ease forwards;
	}
	.beam.top {
		--beam-strength: 0.45;
		rotate: 180deg;
		animation-delay:
			-1.55s,
			-1.55s,
			0s,
			0s,
			0s,
			0s;
	}
	@media (prefers-color-scheme: dark) {
		:global(:root:not([data-theme='light'])) .beam {
			--beam-core: 255 255 255;
			--beam-stroke: 1;
			--beam-inner: 0.8;
			--beam-bloom: 0.85;
		}
	}
	:global(:root[data-theme='dark']) .beam {
		--beam-core: 255 255 255;
		--beam-stroke: 1;
		--beam-inner: 0.8;
		--beam-bloom: 0.85;
	}
	.beam::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		padding: 1px;
		background:
			radial-gradient(
				ellipse calc(35px * var(--beam-w)) calc(28px * var(--beam-h)) at calc(var(--beam-x) * 100%)
					calc(100% + 2px),
				rgb(var(--beam-core) / 0.6) 0%,
				rgb(var(--beam-core) / 0.25) 35%,
				transparent 70%
			),
			radial-gradient(
				ellipse calc(45px * var(--beam-w)) calc(36px * var(--beam-h)) at calc(var(--beam-x) * 100%)
					calc(100% + 2px),
				rgb(255, 50, 100),
				transparent
			),
			radial-gradient(
				ellipse calc(35px * var(--beam-w)) calc(32px * var(--beam-h)) at
					calc(var(--beam-x) * 100% + 65px) calc(100%),
				rgb(40, 140, 255),
				transparent
			),
			radial-gradient(
				ellipse calc(40px * var(--beam-w)) calc(28px * var(--beam-h)) at
					calc(var(--beam-x) * 100% - 60px) calc(100% + 2px),
				rgb(50, 200, 80),
				transparent
			),
			radial-gradient(
				ellipse calc(35px * var(--beam-w)) calc(34px * var(--beam-h)) at
					calc(var(--beam-x) * 100% - 90px) calc(100%),
				rgb(180, 40, 240),
				transparent
			),
			radial-gradient(
				ellipse calc(38px * var(--beam-w)) calc(30px * var(--beam-h)) at
					calc(var(--beam-x) * 100% + 85px) calc(100% - 1px),
				rgb(30, 185, 170),
				transparent
			),
			radial-gradient(
				ellipse calc(50px * var(--beam-w)) calc(24px * var(--beam-h)) at
					calc(var(--beam-x) * 100% + 35px) calc(100% + 1px),
				rgb(100, 70, 255),
				transparent
			),
			radial-gradient(
				ellipse calc(40px * var(--beam-w)) calc(22px * var(--beam-h)) at
					calc(var(--beam-x) * 100% - 35px) calc(100%),
				rgb(40, 140, 255),
				transparent
			),
			radial-gradient(
				ellipse calc(35px * var(--beam-w)) calc(28px * var(--beam-h)) at
					calc(var(--beam-x) * 100% + 110px) calc(100% + 1px),
				rgb(255, 120, 40),
				transparent
			),
			radial-gradient(
				ellipse calc(30px * var(--beam-w)) calc(30px * var(--beam-h)) at
					calc(var(--beam-x) * 100% - 110px) calc(100% - 1px),
				rgb(240, 50, 180),
				transparent
			);
		-webkit-mask:
			radial-gradient(
				ellipse calc(78px * var(--beam-w)) calc(60px * var(--beam-h)) at calc(var(--beam-x) * 100%)
					100%,
				white 0%,
				rgba(255, 255, 255, 0.5) 45%,
				transparent 100%
			),
			linear-gradient(#fff 0 0) content-box,
			linear-gradient(#fff 0 0);
		-webkit-mask-composite: source-in, xor;
		mask:
			radial-gradient(
				ellipse calc(78px * var(--beam-w)) calc(60px * var(--beam-h)) at calc(var(--beam-x) * 100%)
					100%,
				white 0%,
				rgba(255, 255, 255, 0.5) 45%,
				transparent 100%
			),
			linear-gradient(#fff 0 0) content-box,
			linear-gradient(#fff 0 0);
		mask-composite: intersect, exclude;
		pointer-events: none;
		z-index: 2;
		opacity: calc(
			var(--beam-opacity) * var(--beam-edge) * var(--beam-stroke) * var(--beam-strength)
		);
		animation: beam-hue-shift 12s ease-in-out infinite;
	}
	.beam::before {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		background:
			radial-gradient(
				ellipse calc(33px * var(--beam-w)) calc(30px * var(--beam-h)) at calc(var(--beam-x) * 100%)
					calc(100%),
				rgba(255, 50, 100, 0.48),
				transparent
			),
			radial-gradient(
				ellipse calc(24px * var(--beam-w)) calc(26px * var(--beam-h)) at
					calc(var(--beam-x) * 100% + 39px) calc(100% - 3px),
				rgba(40, 180, 220, 0.42),
				transparent
			),
			radial-gradient(
				ellipse calc(27px * var(--beam-w)) calc(24px * var(--beam-h)) at
					calc(var(--beam-x) * 100% - 36px) calc(100%),
				rgba(50, 200, 80, 0.48),
				transparent
			),
			radial-gradient(
				ellipse calc(23px * var(--beam-w)) calc(28px * var(--beam-h)) at
					calc(var(--beam-x) * 100% - 54px) calc(100% - 2px),
				rgba(180, 40, 240, 0.42),
				transparent
			),
			radial-gradient(
				ellipse calc(24px * var(--beam-w)) calc(24px * var(--beam-h)) at
					calc(var(--beam-x) * 100% + 51px) calc(100% - 1px),
				rgba(255, 160, 30, 0.5),
				transparent
			),
			radial-gradient(
				ellipse calc(30px * var(--beam-w)) calc(20px * var(--beam-h)) at
					calc(var(--beam-x) * 100% + 21px) calc(100%),
				rgba(100, 70, 255, 0.45),
				transparent
			),
			radial-gradient(
				ellipse calc(25px * var(--beam-w)) calc(18px * var(--beam-h)) at
					calc(var(--beam-x) * 100% - 21px) calc(100% - 2px),
				rgba(40, 140, 255, 0.4),
				transparent
			),
			radial-gradient(
				ellipse calc(21px * var(--beam-w)) calc(24px * var(--beam-h)) at
					calc(var(--beam-x) * 100% + 66px) calc(100%),
				rgba(240, 50, 180, 0.45),
				transparent
			),
			radial-gradient(
				ellipse calc(18px * var(--beam-w)) calc(26px * var(--beam-h)) at
					calc(var(--beam-x) * 100% - 66px) calc(100% - 1px),
				rgba(30, 185, 170, 0.52),
				transparent
			);
		box-shadow: inset 0 0 9px 1px rgb(var(--beam-core) / 0.14);
		-webkit-mask-image:
			radial-gradient(
				ellipse calc(78px * var(--beam-w)) calc(60px * var(--beam-h)) at calc(var(--beam-x) * 100%)
					100%,
				white 0%,
				rgba(255, 255, 255, 0.5) 45%,
				transparent 100%
			),
			linear-gradient(white, transparent 28px, transparent calc(100% - 28px), white),
			linear-gradient(to right, white, transparent 28px, transparent calc(100% - 28px), white);
		-webkit-mask-composite: source-in, source-over;
		mask-image:
			radial-gradient(
				ellipse calc(78px * var(--beam-w)) calc(60px * var(--beam-h)) at calc(var(--beam-x) * 100%)
					100%,
				white 0%,
				rgba(255, 255, 255, 0.5) 45%,
				transparent 100%
			),
			linear-gradient(white, transparent 28px, transparent calc(100% - 28px), white),
			linear-gradient(to right, white, transparent 28px, transparent calc(100% - 28px), white);
		mask-composite: intersect, add;
		pointer-events: none;
		z-index: 1;
		opacity: calc(
			var(--beam-opacity) * var(--beam-edge) * var(--beam-inner) * var(--beam-strength)
		);
		animation: beam-hue-shift 12s ease-in-out infinite;
	}
	.bloom {
		position: absolute;
		inset: 0;
		border-radius: inherit;
		padding: 0;
		-webkit-mask: radial-gradient(
			ellipse calc(84px * var(--beam-w)) calc(110px * var(--beam-h)) at calc(var(--beam-x) * 100%)
				100%,
			white 0%,
			rgba(255, 255, 255, 0.5) 35%,
			transparent 100%
		);
		-webkit-mask-composite: source-over;
		mask: radial-gradient(
			ellipse calc(84px * var(--beam-w)) calc(110px * var(--beam-h)) at calc(var(--beam-x) * 100%)
				100%,
			white 0%,
			rgba(255, 255, 255, 0.5) 35%,
			transparent 100%
		);
		mask-composite: add;
		background:
			radial-gradient(
				ellipse calc(0.8px * var(--beam-spike)) calc(92px * var(--beam-h)) at 8% calc(100% - 2px),
				rgb(200, 30, 60),
				rgba(200, 30, 60, 0.85) 30%,
				transparent 88%
			),
			radial-gradient(
				ellipse calc(10px * var(--beam-spike2)) calc(35px * var(--beam-h)) at 22% calc(100% - 4px),
				rgb(20, 150, 140),
				rgba(20, 150, 140, 0.7) 50%,
				transparent 95%
			),
			radial-gradient(
				ellipse calc(2px * (2 - var(--beam-spike))) calc(72px * var(--beam-h)) at 36%
					calc(100% - 3px),
				rgb(80, 50, 200),
				rgba(80, 50, 200, 0.8) 40%,
				transparent 90%
			),
			radial-gradient(
				ellipse calc(14px * var(--beam-spike2)) calc(28px * var(--beam-h)) at 50% calc(100% - 2px),
				rgba(210, 130, 0, 0.7),
				rgba(210, 130, 0, 0.46) 55%,
				transparent 96%
			),
			radial-gradient(
				ellipse calc(1.2px * (2 - var(--beam-spike2))) calc(85px * var(--beam-h)) at 64%
					calc(100% - 4px),
				rgb(30, 160, 70),
				rgba(30, 160, 70, 0.82) 35%,
				transparent 89%
			),
			radial-gradient(
				ellipse calc(7px * var(--beam-spike)) calc(45px * var(--beam-h)) at 78% calc(100% - 2px),
				rgb(160, 30, 190),
				rgba(160, 30, 190, 0.7) 48%,
				transparent 94%
			),
			radial-gradient(
				ellipse calc(1px * (2 - var(--beam-spike))) calc(60px * var(--beam-h)) at 92%
					calc(100% - 3px),
				rgb(30, 100, 200),
				rgba(30, 100, 200, 0.78) 42%,
				transparent 91%
			),
			radial-gradient(
				ellipse calc(50px * var(--beam-w)) calc(32px * var(--beam-h)) at calc(var(--beam-x) * 100%)
					calc(100%),
				rgb(var(--beam-core) / 0.5) 0%,
				rgb(var(--beam-core) / 0.18) 30%,
				rgb(var(--beam-core) / 0.03) 60%,
				transparent 85%
			);

		pointer-events: none;
		z-index: 3;

		opacity: calc(
			var(--beam-opacity) * var(--beam-edge) * var(--beam-bloom) * var(--beam-strength)
		);
		animation: beam-hue-shift-bloom 8s ease-in-out infinite;
	}
	@keyframes beam-travel {
		0% {
			--beam-x: 0.06;
			--beam-w: 0.5;
		}
		10% {
			--beam-x: 0.15;
			--beam-w: 0.8;
		}
		20% {
			--beam-x: 0.25;
			--beam-w: 1.1;
		}
		30% {
			--beam-x: 0.35;
			--beam-w: 1.3;
		}
		40% {
			--beam-x: 0.44;
			--beam-w: 1.45;
		}
		50% {
			--beam-x: 0.5;
			--beam-w: 1.5;
		}
		60% {
			--beam-x: 0.56;
			--beam-w: 1.45;
		}
		70% {
			--beam-x: 0.65;
			--beam-w: 1.3;
		}
		80% {
			--beam-x: 0.75;
			--beam-w: 1.1;
		}
		90% {
			--beam-x: 0.85;
			--beam-w: 0.8;
		}
		100% {
			--beam-x: 0.94;
			--beam-w: 0.5;
		}
	}
	@keyframes beam-edge-fade {
		0% {
			--beam-edge: 0;
		}
		12.5% {
			--beam-edge: 0;
		}
		32.5% {
			--beam-edge: 1;
		}
		67.5% {
			--beam-edge: 1;
		}
		87.5% {
			--beam-edge: 0;
		}
		100% {
			--beam-edge: 0;
		}
	}
	@keyframes beam-breathe {
		0%,
		100% {
			--beam-h: 0.8;
		}
		25% {
			--beam-h: 1.25;
		}
		55% {
			--beam-h: 0.85;
		}
		80% {
			--beam-h: 1.3;
		}
	}
	@keyframes beam-spike {
		0% {
			--beam-spike: 0.8;
		}
		25% {
			--beam-spike: 1.3;
		}
		50% {
			--beam-spike: 0.9;
		}
		75% {
			--beam-spike: 1.4;
		}
		100% {
			--beam-spike: 0.8;
		}
	}
	@keyframes beam-spike2 {
		0% {
			--beam-spike2: 1.2;
		}
		25% {
			--beam-spike2: 0.7;
		}
		50% {
			--beam-spike2: 1.4;
		}
		75% {
			--beam-spike2: 0.8;
		}
		100% {
			--beam-spike2: 1.2;
		}
	}
	@keyframes beam-fade-in {
		to {
			--beam-opacity: 1;
		}
	}
	@keyframes beam-hue-shift {
		0% {
			filter: hue-rotate(-13deg) brightness(1.3) saturate(1.95);
		}
		50% {
			filter: hue-rotate(13deg) brightness(1.3) saturate(1.95);
		}
		100% {
			filter: hue-rotate(-13deg) brightness(1.3) saturate(1.95);
		}
	}
	@keyframes beam-hue-shift-bloom {
		0% {
			filter: blur(8px) hue-rotate(-23deg) brightness(1.3) saturate(1.95);
		}
		50% {
			filter: blur(8px) hue-rotate(23deg) brightness(1.3) saturate(1.95);
		}
		100% {
			filter: blur(8px) hue-rotate(-23deg) brightness(1.3) saturate(1.95);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.beam {
			display: none;
		}
	}
</style>
