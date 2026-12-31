/*
  Decides whether bytes are really a JPEG and returns a freshly drawn copy.
  The copy is built from pixels alone, so hidden location data, comments, scripts or a second
  file glued onto the end cannot survive.
*/
interface Codec {
  decode(data: Uint8Array, options: Record<string, unknown>): { width: number; height: number; data: Uint8Array }
  encode(image: { width: number; height: number; data: Uint8Array }, quality: number): { data: Uint8Array }
}
export const MAX_BYTES = 1_048_576
export const MAX_SIDE = 1280
export class BadPicture extends Error {}

/** Reads the size from the file's own header before decoding, so a tiny file can't claim to be enormous. */
export function size(b: Uint8Array): { width: number; height: number } {
  if (b.length < 100 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) throw new BadPicture('not a JPEG')
  let i = 2
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) throw new BadPicture('broken file')
    const mark = b[i + 1]!
    if (mark === 0xff) { i += 1; continue }
    const length = (b[i + 2]! << 8) | b[i + 3]!
    if (length < 2) throw new BadPicture('broken file')
    if (mark >= 0xc0 && mark <= 0xcf && mark !== 0xc4 && mark !== 0xc8 && mark !== 0xcc) return { height: (b[i + 5]! << 8) | b[i + 6]!, width: (b[i + 7]! << 8) | b[i + 8]! }
    if (mark === 0xda || mark === 0xd9) break
    i += 2 + length
  }
  throw new BadPicture('no picture inside')
}

export function clean(bytes: Uint8Array, codec: Codec): Uint8Array {
  if (bytes.length > MAX_BYTES) throw new BadPicture('too big')
  const { width, height } = size(bytes)
  if (width < 32 || height < 32 || width > MAX_SIDE || height > MAX_SIDE) throw new BadPicture('wrong size')
  let image
  try { image = codec.decode(bytes, { useTArray: true, formatAsRGBA: true, tolerantDecoding: false, maxResolutionInMP: 2, maxMemoryUsageInMB: 64 }) } catch { throw new BadPicture('does not decode') }
  if (image.width !== width || image.height !== height) throw new BadPicture('sizes disagree')
  /* Only size and pixels: the codec would otherwise carry hidden data across. */
  return new Uint8Array(codec.encode({ width, height, data: image.data }, 82).data)
}
