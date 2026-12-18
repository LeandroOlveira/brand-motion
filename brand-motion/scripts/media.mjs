// Acesso a ffmpeg/ffprobe: usa os que vêm com o Remotion do workspace atual
// e cai para os do sistema. O ffmpeg do Remotion tem poucos filtros, por isso
// a análise de imagem e as folhas de contato são feitas aqui em Node.
import {spawn, spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import path from 'node:path';

const findRemotionCli = () => {
	try {
		const require = createRequire(path.join(process.cwd(), 'noop.js'));
		const pkgPath = require.resolve('@remotion/cli/package.json');
		const {bin} = require(pkgPath);
		return path.join(path.dirname(pkgPath), typeof bin === 'string' ? bin : bin.remotion);
	} catch {
		return null;
	}
};

const cli = findRemotionCli();
const command = (tool, args) => (cli ? [process.execPath, [cli, tool, ...args]] : [tool, args]);

export const fail = (message, code = 1) => {
	console.error(message);
	process.exit(code);
};

export const run = (tool, args, {allowFail = false} = {}) => {
	const [cmd, argv] = command(tool, args);
	const res = spawnSync(cmd, argv, {maxBuffer: 1024 * 1024 * 1024});
	if (res.error) fail(`Não encontrei ${tool}. Rode a partir de ~/brand-motion (com o Remotion instalado). ${res.error.message}`);
	if (res.status !== 0 && !allowFail) fail(`${tool} falhou:\n${res.stderr?.toString().slice(-2000)}`);
	return {stdout: res.stdout, stderr: res.stderr?.toString() ?? '', status: res.status};
};

export const probe = (file) => {
	const {stdout} = run('ffprobe', [
		'-v', 'error',
		'-show_entries', 'format=duration:stream=codec_type,width,height,r_frame_rate,color_space,color_primaries,color_transfer',
		'-of', 'json',
		file,
	]);
	const data = JSON.parse(stdout.toString());
	const video = data.streams.find((s) => s.codec_type === 'video' && s.width);
	const [num, den] = (video?.r_frame_rate ?? '0/1').split('/').map(Number);
	return {
		duration: Number(data.format.duration),
		hasAudio: data.streams.some((s) => s.codec_type === 'audio'),
		width: video?.width,
		height: video?.height,
		fps: den ? num / den : 0,
		color: [video?.color_primaries, video?.color_transfer, video?.color_space],
	};
};

/** Decodifica o vídeo em quadros crus e chama onFrame(buffer, índice). */
export const forEachFrame = (file, {width, height, pix = 'gray', start, duration}, onFrame) =>
	new Promise((resolve, reject) => {
		const size = width * height * (pix === 'gray' ? 1 : 3);
		const args = ['-v', 'error'];
		if (start !== undefined) args.push('-ss', String(start));
		if (duration !== undefined) args.push('-t', String(duration));
		args.push('-i', file, '-an', '-vf', `scale=${width}:${height},format=${pix}`,
			'-f', 'image2pipe', '-c:v', 'rawvideo', '-pix_fmt', pix, '-');
		const [cmd, argv] = command('ffmpeg', args);
		const child = spawn(cmd, argv, {stdio: ['ignore', 'pipe', 'pipe']});
		let pending = Buffer.alloc(0);
		let index = 0;
		let errors = '';
		child.stdout.on('data', (chunk) => {
			pending = pending.length ? Buffer.concat([pending, chunk]) : chunk;
			let offset = 0;
			while (pending.length - offset >= size) {
				onFrame(pending.subarray(offset, offset + size), index++);
				offset += size;
			}
			pending = Buffer.from(pending.subarray(offset));
		});
		child.stderr.on('data', (d) => (errors += d));
		child.on('error', reject);
		child.on('close', (code) => (code === 0 ? resolve(index) : reject(new Error(errors.slice(-2000)))));
	});

/** Áudio como amostras mono em Float32 (-1..1). */
export const decodeAudio = (file, rate = 22050) => {
	const {stdout} = run('ffmpeg', ['-v', 'error', '-i', file, '-vn', '-ac', '1', '-ar', String(rate),
		'-c:a', 'pcm_s16le', '-f', 'wav', '-']);
	let pos = 12;
	while (pos + 8 <= stdout.length) {
		const id = stdout.toString('ascii', pos, pos + 4);
		const declared = stdout.readUInt32LE(pos + 4);
		if (id === 'data') {
			// com saída em pipe o tamanho declarado não é confiável
			const available = stdout.length - pos - 8;
			const length = declared === 0 || declared > available ? available : declared;
			const out = new Float32Array(Math.floor(length / 2));
			for (let i = 0; i < out.length; i++) out[i] = stdout.readInt16LE(pos + 8 + i * 2) / 32768;
			return {samples: out, rate};
		}
		pos += 8 + declared + (declared % 2);
	}
	return fail('Não encontrei amostras de áudio no arquivo.');
};

/** Medidas de loudness (EBU R128) pelo filtro loudnorm. */
export const measureLoudness = (file, target = 'I=-14:TP=-1.5:LRA=11') => {
	const {stderr} = run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-vn',
		'-af', `loudnorm=${target}:print_format=json`, '-f', 'null', '-']);
	const match = stderr.match(/\{[^{}]*"input_i"[^{}]*\}/);
	return match ? JSON.parse(match[0]) : null;
};

export const parseArgs = (argv, flags = []) => {
	const positional = [];
	const options = {};
	for (let i = 0; i < argv.length; i++) {
		const a = argv[i];
		if (!a.startsWith('--')) positional.push(a);
		else if (flags.includes(a.slice(2))) options[a.slice(2)] = true;
		else options[a.slice(2)] = argv[++i];
	}
	return {positional, options};
};
