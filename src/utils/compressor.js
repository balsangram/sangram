const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let i = 0; i < 256; i += 1) {
    let c = i
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    table[i] = c >>> 0
  }
  return table
})()

function crc32(bytes) {
  let crc = 0xffffffff
  for (let i = 0; i < bytes.length; i += 1) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

async function deflateRaw(bytes) {
  if (typeof CompressionStream === 'undefined' || bytes.length === 0) {
    return null
  }
  try {
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))
    const buffer = await new Response(stream).arrayBuffer()
    return new Uint8Array(buffer)
  } catch {
    return null
  }
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  const value = bytes / 1024 ** idx
  return `${value >= 10 || idx === 0 ? Math.round(value) : value.toFixed(1)} ${units[idx]}`
}

export function getBaseName(filename) {
  const dotIdx = filename.lastIndexOf('.')
  return dotIdx > 0 ? filename.slice(0, dotIdx) : filename
}

export async function compressImageFile(file, { quality = 0.75, format = 'image/webp', maxWidth = 0 } = {}) {
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Could not decode image'))
      el.src = objectUrl
    })

    const naturalW = img.naturalWidth || img.width || 1
    const naturalH = img.naturalHeight || img.height || 1
    const scale = maxWidth > 0 && naturalW > maxWidth ? maxWidth / naturalW : 1
    const targetW = Math.max(1, Math.round(naturalW * scale))
    const targetH = Math.max(1, Math.round(naturalH * scale))

    const canvas = document.createElement('canvas')
    canvas.width = targetW
    canvas.height = targetH
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D unavailable')

    if (format === 'image/jpeg') {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, targetW, targetH)
    }
    ctx.drawImage(img, 0, 0, targetW, targetH)

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) resolve(result)
          else reject(new Error('Failed to encode image'))
        },
        format,
        format === 'image/png' ? undefined : quality
      )
    })

    const extMap = {
      'image/webp': 'webp',
      'image/jpeg': 'jpg',
      'image/png': 'png',
    }
    const ext = extMap[format] || 'webp'
    const baseName = getBaseName(file.name)

    return {
      blob,
      name: `${baseName}-compressed.${ext}`,
      width: targetW,
      height: targetH,
      originalWidth: naturalW,
      originalHeight: naturalH,
    }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

export async function createZipBlob(files) {
  const encoder = new TextEncoder()
  const now = new Date()
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f)
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f)

  const localParts = []
  const centralParts = []
  const usedNames = new Set()
  let offset = 0

  for (const file of files) {
    let entryName = file.name || 'file'
    if (usedNames.has(entryName)) {
      const base = getBaseName(entryName)
      const ext = entryName.includes('.') ? entryName.slice(entryName.lastIndexOf('.')) : ''
      let n = 2
      while (usedNames.has(`${base}-${n}${ext}`)) n += 1
      entryName = `${base}-${n}${ext}`
    }
    usedNames.add(entryName)

    const nameBytes = encoder.encode(entryName)
    const rawBytes = new Uint8Array(await file.arrayBuffer())
    const crc = crc32(rawBytes)
    const deflated = await deflateRaw(rawBytes)
    const useDeflate = Boolean(deflated && deflated.length < rawBytes.length)
    const payload = useDeflate ? deflated : rawBytes
    const method = useDeflate ? 8 : 0

    const localHeader = new Uint8Array(30 + nameBytes.length)
    const lv = new DataView(localHeader.buffer)
    lv.setUint32(0, 0x04034b50, true)
    lv.setUint16(4, 20, true)
    lv.setUint16(6, 0x0800, true)
    lv.setUint16(8, method, true)
    lv.setUint16(10, dosTime, true)
    lv.setUint16(12, dosDate, true)
    lv.setUint32(14, crc, true)
    lv.setUint32(18, payload.length, true)
    lv.setUint32(22, rawBytes.length, true)
    lv.setUint16(26, nameBytes.length, true)
    lv.setUint16(28, 0, true)
    localHeader.set(nameBytes, 30)

    localParts.push(localHeader, payload)

    const centralHeader = new Uint8Array(46 + nameBytes.length)
    const cv = new DataView(centralHeader.buffer)
    cv.setUint32(0, 0x02014b50, true)
    cv.setUint16(4, 20, true)
    cv.setUint16(6, 20, true)
    cv.setUint16(8, 0x0800, true)
    cv.setUint16(10, method, true)
    cv.setUint16(12, dosTime, true)
    cv.setUint16(14, dosDate, true)
    cv.setUint32(16, crc, true)
    cv.setUint32(20, payload.length, true)
    cv.setUint32(24, rawBytes.length, true)
    cv.setUint16(28, nameBytes.length, true)
    cv.setUint16(30, 0, true)
    cv.setUint16(32, 0, true)
    cv.setUint16(34, 0, true)
    cv.setUint16(36, 0, true)
    cv.setUint32(38, 0, true)
    cv.setUint32(42, offset, true)
    centralHeader.set(nameBytes, 46)

    centralParts.push(centralHeader)
    offset += localHeader.length + payload.length
  }

  let centralSize = 0
  for (const part of centralParts) centralSize += part.length

  const endRecord = new Uint8Array(22)
  const ev = new DataView(endRecord.buffer)
  ev.setUint32(0, 0x06054b50, true)
  ev.setUint16(4, 0, true)
  ev.setUint16(6, 0, true)
  ev.setUint16(8, files.length, true)
  ev.setUint16(10, files.length, true)
  ev.setUint32(12, centralSize, true)
  ev.setUint32(16, offset, true)
  ev.setUint16(20, 0, true)

  const archiveName =
    files.length === 1 ? `${getBaseName(files[0].name)}.zip` : `compressed-${files.length}-files.zip`

  return {
    blob: new Blob([...localParts, ...centralParts, endRecord], { type: 'application/zip' }),
    name: archiveName,
  }
}

