// Builds dist/super-v-web.zip for itch.io, Newgrounds or any web-game host.
// Run: npm run package
// The zip holds only what the game needs (index.html at the top level, as itch.io requires).
import {readFileSync, writeFileSync, mkdirSync, readdirSync, statSync} from 'node:fs';
import {join, relative, sep} from 'node:path';
import {deflateRawSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';

const root = join(fileURLToPath(import.meta.url), '..', '..');
const INCLUDE = ['index.html', 'favicon.svg', 'manifest.webmanifest', 'sw.js', 'LICENSE', 'css', 'js', 'assets'];
const SKIP = [/^assets\/super-v(-classic)?\.png$/]; // full-size source art, not used by the game

function walk(path) {
  const full = join(root, path);
  if (statSync(full).isDirectory()) return readdirSync(full).sort().flatMap(name => walk(path + '/' + name));
  return SKIP.some(re => re.test(path)) ? [] : [path];
}
const files = INCLUDE.flatMap(walk);

// --- minimal zip writer (deflate, no dependencies) ---
const crcTable = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = buf => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const now = new Date(), dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1), dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();

const local = [], central = [];
let offset = 0;
for (const path of files) {
  const data = readFileSync(join(root, path)), packed = deflateRawSync(data, {level: 9});
  const useDeflate = packed.length < data.length, body = useDeflate ? packed : data, name = Buffer.from(path, 'utf8'), crc = crc32(data);
  const head = Buffer.alloc(30);
  head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(20, 4); head.writeUInt16LE(0x0800, 6); head.writeUInt16LE(useDeflate ? 8 : 0, 8);
  head.writeUInt16LE(dosTime, 10); head.writeUInt16LE(dosDate, 12); head.writeUInt32LE(crc, 14); head.writeUInt32LE(body.length, 18); head.writeUInt32LE(data.length, 22);
  head.writeUInt16LE(name.length, 26); head.writeUInt16LE(0, 28);
  local.push(head, name, body);
  const entry = Buffer.alloc(46);
  entry.writeUInt32LE(0x02014b50, 0); entry.writeUInt16LE(20, 4); entry.writeUInt16LE(20, 6); entry.writeUInt16LE(0x0800, 8); entry.writeUInt16LE(useDeflate ? 8 : 0, 10);
  entry.writeUInt16LE(dosTime, 12); entry.writeUInt16LE(dosDate, 14); entry.writeUInt32LE(crc, 16); entry.writeUInt32LE(body.length, 20); entry.writeUInt32LE(data.length, 24);
  entry.writeUInt16LE(name.length, 28); entry.writeUInt32LE(offset, 42);
  central.push(entry, name);
  offset += head.length + name.length + body.length;
}
const centralSize = central.reduce((n, b) => n + b.length, 0), end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(centralSize, 12); end.writeUInt32LE(offset, 16);

mkdirSync(join(root, 'dist'), {recursive: true});
const out = join(root, 'dist', 'super-v-web.zip'), zip = Buffer.concat([...local, ...central, end]);
writeFileSync(out, zip);
console.log(`${relative(root, out).split(sep).join('/')}: ${files.length} files, ${(zip.length / 1024).toFixed(0)} KB`);
console.log('Upload it to itch.io as an HTML game: see ITCH.md for the page settings and text.');
