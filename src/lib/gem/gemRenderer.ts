import {
	GEM_ASPECT,
	HALF_HEIGHT,
	VERTEX_FLOATS,
	gemMesh,
	gemPose,
	sparklesAt
} from './gemScene.ts';

export const CANVAS_REACH = 1.4;
const MAX_PIXEL_RATIO = 2;
const FLOAT_BYTES = 4;
const FACET_STRIDE = 7;
const SPARKLE_FLOATS = 5;

const GEM_VERTEX = `
attribute vec3 position;
attribute vec2 uv;
attribute vec3 normal;
attribute float facet;
uniform float angle;
uniform float hop;
uniform vec2 extent;
uniform float flashFacet;
varying vec2 vUv;
varying vec3 vNormal;
varying float vFlash;
varying vec2 vPlace;
void main() {
	float c = cos(angle);
	float s = sin(angle);
	mat3 turn = mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
	vec3 turned = turn * position;
	vUv = uv;
	vNormal = turn * normal;
	vPlace = turned.xy;
	vFlash = 1.0 - step(0.5, abs(facet - flashFacet));
	gl_Position = vec4((turned.xy + vec2(0.0, hop)) / extent, -turned.z * 0.5, 1.0);
}`;

const GEM_FRAGMENT = `
precision mediump float;
uniform sampler2D picture;
uniform float motion;
uniform float glint;
uniform float flash;
uniform float shineTurn;
uniform float shineStrength;
varying vec2 vPlace;
varying vec2 vUv;
varying vec3 vNormal;
varying float vFlash;
void main() {
	vec4 base = texture2D(picture, vUv);
	if (base.a < 0.02) discard;
	vec3 normal = normalize(vNormal);
	vec3 light = normalize(vec3(-0.45, 0.6, 0.65));
	float diffuse = max(dot(normal, light), 0.0);
	float shine = pow(max(dot(normal, normalize(light + vec3(0.0, 0.0, 1.0))), 0.0), 24.0);
	vec3 color = base.rgb * mix(1.0, 0.45 + 0.85 * diffuse, motion);
	color += vec3(1.0, 0.86, 0.55) * shine * motion * 0.8 * base.a;
	float across = vUv.x + vUv.y * 0.45 - mix(-0.35, 1.8, glint);
	float band = exp(-across * across * 90.0) + 0.4 * exp(-pow(across + 0.2, 2.0) * 500.0);
	color += vec3(1.0, 0.95, 0.8) * band * step(0.0, glint) * 0.8 * base.a;
	color += vec3(1.0, 0.9, 0.6) * vFlash * flash * 0.4 * base.a;
	float sweep = 2.356 - shineTurn * 6.2832;
	vec2 heading = vec2(cos(sweep), sin(sweep));
	float beam = pow(max(dot(normalize(vPlace + vec2(0.0001)), heading), 0.0), 10.0);
	float reach = smoothstep(0.05, 0.45, length(vPlace));
	color += vec3(1.0, 0.96, 0.82) * beam * reach * shineStrength * base.a;
	gl_FragColor = vec4(min(color, vec3(base.a)), base.a);
}`;

const SPARKLE_VERTEX = `
attribute vec2 position;
attribute float size;
attribute float alpha;
attribute float warmth;
uniform float pixels;
varying float vAlpha;
varying float vWarmth;
void main() {
	vAlpha = alpha;
	vWarmth = warmth;
	gl_PointSize = size * pixels;
	gl_Position = vec4(position, -0.9, 1.0);
}`;

const SPARKLE_FRAGMENT = `
precision mediump float;
varying float vAlpha;
varying float vWarmth;
void main() {
	vec2 at = abs(gl_PointCoord * 2.0 - 1.0);
	float edge = pow(at.x, 0.55) + pow(at.y, 0.55);
	float star = 1.0 - smoothstep(0.75, 1.05, edge);
	float core = 1.0 - smoothstep(0.0, 0.35, length(at));
	float cover = clamp(star + core * 0.6, 0.0, 1.0) * vAlpha;
	vec3 tint = mix(vec3(1.0, 0.98, 0.92), vec3(1.0, 0.66, 0.14), vWarmth);
	gl_FragColor = vec4(mix(tint, vec3(1.0), core * 0.6) * cover, cover);
}`;

interface Program {
	readonly program: WebGLProgram;
	readonly buffer: WebGLBuffer;
}

function compile(gl: WebGLRenderingContext, kind: number, source: string): WebGLShader {
	const shader = gl.createShader(kind);
	if (!shader) throw new Error('Could not create a shader');
	gl.shaderSource(shader, source);
	gl.compileShader(shader);
	if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
		throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader did not compile');
	}
	return shader;
}

function build(gl: WebGLRenderingContext, vertex: string, fragment: string): Program {
	const program = gl.createProgram();
	const shaders = [
		compile(gl, gl.VERTEX_SHADER, vertex),
		compile(gl, gl.FRAGMENT_SHADER, fragment)
	];
	for (const shader of shaders) gl.attachShader(program, shader);
	gl.linkProgram(program);
	for (const shader of shaders) gl.deleteShader(shader);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
		throw new Error(gl.getProgramInfoLog(program) ?? 'Program did not link');
	}
	return { program, buffer: gl.createBuffer() };
}

function bindAttributes(
	gl: WebGLRenderingContext,
	{ program, buffer }: Program,
	stride: number,
	layout: readonly (readonly [string, number])[]
): number[] {
	gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
	let offset = 0;
	return layout.map(([name, size]) => {
		const location = gl.getAttribLocation(program, name);
		gl.enableVertexAttribArray(location);
		gl.vertexAttribPointer(
			location,
			size,
			gl.FLOAT,
			false,
			stride * FLOAT_BYTES,
			offset * FLOAT_BYTES
		);
		offset += size;
		return location;
	});
}

function createPainter(
	gl: WebGLRenderingContext,
	canvas: HTMLCanvasElement,
	image: HTMLImageElement
): { draw: (ms: number | null) => void; dispose: () => void } {
	const mesh = gemMesh();
	const gem = build(gl, GEM_VERTEX, GEM_FRAGMENT);
	const stars = build(gl, SPARKLE_VERTEX, SPARKLE_FRAGMENT);
	const uniform = (name: string) => gl.getUniformLocation(gem.program, name);
	const uniforms = {
		angle: uniform('angle'),
		hop: uniform('hop'),
		extent: uniform('extent'),
		motion: uniform('motion'),
		glint: uniform('glint'),
		flash: uniform('flash'),
		flashFacet: uniform('flashFacet'),
		shineTurn: uniform('shineTurn'),
		shineStrength: uniform('shineStrength')
	};
	const pixels = gl.getUniformLocation(stars.program, 'pixels');

	gl.bindBuffer(gl.ARRAY_BUFFER, gem.buffer);
	gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);

	const texture = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	gl.enable(gl.BLEND);
	gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

	function draw(ms: number | null) {
		const ratio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
		const width = Math.round(canvas.clientWidth * ratio);
		const height = Math.round(width / GEM_ASPECT);
		if (canvas.width !== width || canvas.height !== height) {
			canvas.width = width;
			canvas.height = height;
		}
		const pose = gemPose(ms);
		gl.viewport(0, 0, width, height);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

		gl.enable(gl.DEPTH_TEST);
		gl.useProgram(gem.program);
		const gemLocations = bindAttributes(gl, gem, VERTEX_FLOATS, [
			['position', 3],
			['uv', 2],
			['normal', 3],
			['facet', 1]
		]);
		gl.uniform1f(uniforms.angle, pose.angle);
		gl.uniform1f(uniforms.hop, (pose.lift * 2 * CANVAS_REACH) / canvas.clientWidth);
		gl.uniform1f(uniforms.shineTurn, pose.shine ?? 0);
		gl.uniform1f(uniforms.shineStrength, pose.shine === null ? 0 : pose.motion);
		gl.uniform2f(uniforms.extent, CANVAS_REACH, CANVAS_REACH * HALF_HEIGHT);
		gl.uniform1f(uniforms.motion, pose.motion);
		gl.uniform1f(uniforms.glint, pose.glint ?? -1);
		gl.uniform1f(uniforms.flash, pose.flash);
		gl.uniform1f(uniforms.flashFacet, (pose.flashCycle * FACET_STRIDE + 2) % mesh.facets);
		gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
		for (const location of gemLocations) gl.disableVertexAttribArray(location);

		const sparkles = sparklesAt(ms);
		if (sparkles.length === 0) return;
		gl.disable(gl.DEPTH_TEST);
		gl.useProgram(stars.program);
		const starLocations = bindAttributes(gl, stars, SPARKLE_FLOATS, [
			['position', 2],
			['size', 1],
			['alpha', 1],
			['warmth', 1]
		]);
		const data = sparkles.flatMap((s) => [s.x, s.y, s.size, s.alpha, s.warmth]);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
		gl.uniform1f(pixels, width);
		gl.drawArrays(gl.POINTS, 0, sparkles.length);
		for (const location of starLocations) gl.disableVertexAttribArray(location);
	}

	function dispose() {
		gl.deleteTexture(texture);
		for (const { program, buffer } of [gem, stars]) {
			gl.deleteBuffer(buffer);
			gl.deleteProgram(program);
		}
	}

	return { draw, dispose };
}

export function startGem(
	canvas: HTMLCanvasElement,
	source: string,
	showCanvas: (shown: boolean) => void
): () => void {
	const gl = canvas.getContext('webgl');
	if (!gl) return () => undefined;
	const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const image = new Image();
	let painter: ReturnType<typeof createPainter> | undefined;
	let frame = 0;
	let startedAt: number | undefined;
	let visible = false;

	function tick(now: number) {
		startedAt ??= now;
		painter?.draw(reduced ? null : now - startedAt);
		showCanvas(true);
		frame = !reduced && visible ? requestAnimationFrame(tick) : 0;
	}

	function resume() {
		if (painter && visible && frame === 0) frame = requestAnimationFrame(tick);
	}

	const watcher = new IntersectionObserver(([entry]) => {
		visible = entry?.isIntersecting ?? false;
		resume();
	});

	const lost = () => {
		cancelAnimationFrame(frame);
		painter = undefined;
		showCanvas(false);
	};

	image.onload = () => {
		try {
			painter = createPainter(gl, canvas, image);
			resume();
		} catch (failure) {
			console.warn('Could not draw the gem', failure);
		}
	};
	canvas.addEventListener('webglcontextlost', lost);
	watcher.observe(canvas);
	image.src = source;

	return () => {
		image.onload = null;
		cancelAnimationFrame(frame);
		watcher.disconnect();
		canvas.removeEventListener('webglcontextlost', lost);
		painter?.dispose();
	};
}
