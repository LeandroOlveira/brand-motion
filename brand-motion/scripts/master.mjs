#!/usr/bin/env node
// Normaliza o áudio do render para −14 LUFS (pico até −1 dBTP) em duas passadas.
// O vídeo é copiado sem recodificar.
//   node master.mjs <entrada.mp4> <saida.mp4> [--force]
import {existsSync} from 'node:fs';
import path from 'node:path';
import {fail, measureLoudness, parseArgs, probe, run} from './media.mjs';

const {positional, options} = parseArgs(process.argv.slice(2), ['force']);
const [input, output] = positional.map((p) => path.resolve(p));
if (!input || !output) fail('uso: node master.mjs <entrada.mp4> <saida.mp4> [--force]', 2);
if (!existsSync(input)) fail(`arquivo não encontrado: ${input}`, 2);
if (input === output) fail('a saída precisa ser um arquivo diferente da entrada', 2);
if (existsSync(output) && !options.force) fail(`${output} já existe. Use outro nome (nova versão) ou --force.`, 2);
if (!probe(input).hasAudio) fail('o arquivo não tem áudio: o próprio render é o final');

const target = 'I=-14:TP=-1.5:LRA=11';
const first = measureLoudness(input, target);
if (!first || !Number.isFinite(Number(first.input_i))) fail('não consegui medir o volume (áudio mudo?)');

const filter = `loudnorm=${target}:measured_I=${first.input_i}:measured_TP=${first.input_tp}` +
	`:measured_LRA=${first.input_lra}:measured_thresh=${first.input_thresh}:offset=${first.target_offset}:linear=true`;
run('ffmpeg', ['-v', 'error', '-y', '-i', input, '-c:v', 'copy', '-af', filter,
	'-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', output]);

const after = measureLoudness(output, target);
console.log(`antes: ${first.input_i} LUFS, pico ${first.input_tp} dBTP`);
console.log(`depois: ${after.input_i} LUFS, pico ${after.input_tp} dBTP`);
console.log(output);
