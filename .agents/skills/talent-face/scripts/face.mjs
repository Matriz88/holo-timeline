import { Buffer } from 'node:buffer';
import console from 'node:console';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import process from 'node:process';
import { fileURLToPath, URL } from 'node:url';
import sharp from 'sharp';
import { EYE_LINE, EYE_TO_CHIN } from '../../../../src/lib/timeline.ts';

const root = new URL('../../../../', import.meta.url);
const folder = new URL('.tmp/face/', root);
const pathOf = (name) => fileURLToPath(new URL(name, folder));
const background = '#1c6f96';
const sky = '#a9cbe3';
const red = '#ff2d46';
// The close-up: 20 units of the artwork at 36 pixels each.
const unit = 36;
const units = 20;
const closeSize = units * unit;
const usage = `Usage, from the repository root:
  face.mjs <talent-id>                   draws the whole artwork with a grid
  face.mjs <talent-id> <x> <eyes>        draws the face up close, around that point
  face.mjs <talent-id> <x> <eyes> <chin> previews the portrait with those numbers
  face.mjs --clean                       deletes the pictures`;

async function artwork(id, width) {
  const talents = await readFile(new URL('src/data/talents.yaml', root), 'utf8');
  const entry = talents.split(/^(?=\S)/m).find((block) => block.startsWith(`${id}:`));
  if (!entry) throw new Error(`No talent "${id}" in src/data/talents.yaml`);
  const url = entry.match(/^\s+image:\s*["']?([^\s"']+)/m)?.[1];
  if (!url) throw new Error(`Talent "${id}" has no image, so it needs no face`);
  const response = await globalThis.fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return sharp(Buffer.from(await response.arrayBuffer()))
    .resize({ width })
    .png()
    .toBuffer({ resolveWithObject: true });
}

const svg = (width, height, body) => Buffer.from(`<svg width="${width}" height="${height}">${body}</svg>`);

const paper = (width, height, background, layers) =>
  sharp({ create: { width, height, channels: 4, background } })
    .composite(layers)
    .png();

const across = (y, width, style) => `<line x1="0" x2="${width}" y1="${y}" y2="${y}" ${style}/>`;
const down = (x, height, style) => `<line x1="${x}" x2="${x}" y1="0" y2="${height}" ${style}/>`;

/** A part of the artwork with something drawn over it. x and y are in units of `scale` pixels. */
async function part(image, { x, y, width, height, scale }, drawing) {
  const crop = await sharp(image)
    .extract({ left: x * scale, top: y * scale, width, height })
    .toBuffer();
  return paper(width, height, sky, [{ input: crop }, { input: svg(width, height, drawing) }]).toBuffer();
}

/** Grid lines numbered in percent of the artwork's width, edged in white to show on dark artwork. */
function grid({ x, y, width, height, scale }, every, label) {
  const lines = [];
  const add = (value, at, vertical) => {
    if (value % every !== 0) return;
    const strong = value % label === 0;
    const line = (style) => (vertical ? down(at, height, style) : across(at, width, style));
    const opacity = `stroke-opacity="${strong ? 0.55 : 0.25}"`;
    lines.push(line(`stroke="#fff" stroke-width="3" ${opacity}`), line(`stroke="#000" ${opacity}`));
    const spot = vertical ? `x="${at + 2}" y="${height - 4}"` : `x="2" y="${at - 2}"`;
    const halo = `<text ${spot} font-size="16" stroke="#fff" stroke-width="3">${value}</text>`;
    if (strong) lines.push(halo, `<text ${spot} font-size="16">${value}</text>`);
  };
  for (let value = x + 1; (value - x) * scale < width; value++) add(value, (value - x) * scale, true);
  for (let value = y + 1; (value - y) * scale < height; value++) add(value, (value - y) * scale, false);
  return lines.join('');
}

/** The close-up's top left corner, which keeps the face in the upper half. */
function around(x, eyes, info) {
  const within = (value, most) => Math.max(0, Math.min(most, Math.round(value)));
  return {
    x: within(x - units / 2, 100 - units),
    y: within(eyes - units / 3, Math.floor(info.height / unit) - units),
    width: closeSize,
    height: closeSize,
    scale: unit,
  };
}

async function overview(id) {
  const scale = 8;
  const { data, info } = await artwork(id, 100 * scale);
  const area = { x: 0, y: 0, width: info.width, height: Math.min(600, info.height), scale };
  await writeFile(pathOf(`${id}.png`), await part(data, area, grid(area, 5, 10)));
  console.log(`Open .tmp/face/${id}.png and read roughly where x and eyes are.`);
}

async function closeUp(id, [x, eyes]) {
  const { data, info } = await artwork(id, 100 * unit);
  const area = around(x, eyes, info);
  await writeFile(pathOf(`${id}-close.png`), await part(data, area, grid(area, 1, 2)));
  console.log(`Open .tmp/face/${id}-close.png and read x, eyes and chin, to half a unit.`);
}

async function preview(id, [x, eyes, chin]) {
  const height = 720;
  // The narrowest column on the site: one of four in a 16:9 frame.
  const width = (height * 16) / 9 / 4;
  const size = Math.round((EYE_TO_CHIN / (chin - eyes)) * height);
  const left = Math.round(width / 2 - (size * x) / 100);
  const top = Math.round((EYE_LINE / 100) * height - (size * eyes) / 100);
  const image = await artwork(id, size);
  const cut = {
    left: Math.max(0, -left),
    top: Math.max(0, -top),
    width: Math.min(image.info.width + Math.min(0, left), width - Math.max(0, left)),
    height: Math.min(image.info.height + Math.min(0, top), height - Math.max(0, top)),
  };
  if (cut.width <= 0 || cut.height <= 0) throw new Error('These numbers push the artwork out of the frame');
  const crop = await sharp(image.data).extract(cut).toBuffer();
  const level = `stroke="${red}" stroke-width="2"`;
  const middle = `stroke="${red}" stroke-opacity=".4"`;
  const guides = [EYE_LINE, EYE_LINE + EYE_TO_CHIN].map((percent) => across((percent / 100) * height, width, level));
  const portrait = await paper(width, height, background, [
    { input: crop, left: Math.max(0, left), top: Math.max(0, top) },
    { input: svg(width, height, guides.join('') + down(width / 2, height, middle)) },
  ]).toBuffer();

  const full = await artwork(id, 100 * unit);
  const area = around(x, eyes, full.info);
  const marks = [eyes, chin].map((value) => across((value - area.y) * unit, closeSize, `stroke="${red}"`));
  const zoom = await part(full.data, area, marks.join('') + down((x - area.x) * unit, closeSize, middle));

  const gap = 16;
  await paper(width + gap + closeSize, height, '#fff', [
    { input: portrait, left: 0, top: 0 },
    { input: zoom, left: width + gap, top: 0 },
  ]).toFile(pathOf(`${id}-preview.png`));
  console.log(`Open .tmp/face/${id}-preview.png. If it lines up, add to src/data/faces.yaml:`);
  console.log(`${id}: { x: ${x}, eyes: ${eyes}, chin: ${chin} }`);
}

async function main([id, ...rest]) {
  if (id === '--clean') return rm(folder, { recursive: true, force: true });
  const numbers = rest.map(Number);
  const run = { 0: overview, 2: closeUp, 3: preview }[numbers.length];
  const valid = numbers.every(Number.isFinite) && (numbers.length < 3 || numbers[2] > numbers[1]);
  if (!id || !run || !valid) throw new Error(usage);
  await mkdir(folder, { recursive: true });
  return run(id, numbers);
}

main(process.argv.slice(2)).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
