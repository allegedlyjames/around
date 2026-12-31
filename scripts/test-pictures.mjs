/* Checks the upload cleaner with real, hostile and broken files: node scripts/test-pictures.mjs [path to a jpeg-js module] */
import { createRequire } from 'node:module'
import { clean, size } from '../supabase/functions/upload/clean.ts'
const found = createRequire(import.meta.url)(process.argv[2] ?? 'jpeg-js')
const jpeg = found.jpegjs ?? found
let bad = 0
const ok = (name, yes) => { console.log(yes ? 'ok  ' : 'FAIL', name); if (!yes) bad += 1 }
const refused = (name, make) => { try { clean(make, jpeg); ok(name, false) } catch (e) { ok(`${name} (${e.message})`, e.constructor.name === 'BadPicture') } }
const draw = (w, h) => new Uint8Array(jpeg.encode({ width: w, height: h, data: new Uint8Array(w * h * 4).map((_, i) => (i * 7) % 251) }, 80).data)
const text = (s) => new TextEncoder().encode(s)
const join = (...a) => new Uint8Array(Buffer.concat(a))
const real = draw(512, 512)
const secret = text('Exif\0\0GPSLatitude 54.1524 <script>alert(1)</script>')
const tagged = join(real.slice(0, 2), new Uint8Array([0xff, 0xe1, 0, secret.length + 2]), secret, real.slice(2), text('PK\x03\x04hidden-archive<?php evil'))
const out = clean(tagged, jpeg)
const has = (b, s) => Buffer.from(b).includes(s)
ok('test file really carries a location and a hidden file', has(tagged, 'GPSLatitude') && has(tagged, 'evil'))
ok('location, script and hidden file are gone', !has(out, 'GPSLatitude') && !has(out, '<script') && !has(out, 'evil') && !has(out, 'Exif'))
ok('picture keeps its size', size(out).width === 512 && size(out).height === 512)
refused('PNG renamed to .jpg', join(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), new Uint8Array(200)))
refused('web page renamed to .jpg', text('<html><script>alert(1)</script></html>'.repeat(10)))
refused('JPEG start, web page inside', join(new Uint8Array([0xff, 0xd8, 0xff]), text('<script>alert(1)</script>'.repeat(20))))
refused('SVG with a script', text('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>'.repeat(5)))
refused('cut off halfway through the header', real.slice(0, 150))
const huge = new Uint8Array(real); for (let i = 2; i < huge.length; i += 1) if (huge[i] === 0xff && huge[i + 1] === 0xc0) { huge.set([0xff, 0xff, 0xff, 0xff], i + 5); break }
refused('small file claiming 65535 x 65535', huge)
refused('too small', draw(16, 16)); refused('over 1 MB', join(real, new Uint8Array(1_100_000))); refused('empty', new Uint8Array())
const t = performance.now(); clean(new Uint8Array(jpeg.encode({ width: 1280, height: 960, data: new Uint8Array(1280 * 960 * 4).map((_, i) => (i >> 9) % 256) }, 80).data), jpeg); console.log('largest picture takes', Math.round(performance.now() - t), 'ms')
process.exitCode = bad ? 1 : 0
