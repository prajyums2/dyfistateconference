import sharp from "sharp"
import fs from "fs"
import path from "path"

const SOURCE = "public/images/conference-logo.png"
const OUT_DIR = "public/icons"

// The logo is 339x512 (portrait). Generate square icons by cover-cropping
// to a centered square, plus maskable variants with a safe-zone pad.
async function square(src, size, opts = {}) {
  const { maskable = false } = opts
  let out = sharp(src).resize(size, size, {
    fit: "cover",
    position: "centre",
  })
  if (maskable) {
    // Maskable safe zone: keep logo within central 80%, transparent pad around it.
    const pad = Math.round(size * 0.12)
    out = sharp(src)
      .resize(Math.round(size * 0.7), Math.round(size * 0.7), {
        fit: "cover",
        position: "centre",
      })
      .extend({
        top: pad,
        bottom: pad,
        left: pad,
        right: pad,
        background: { r: 255, g: 255, b: 255, alpha: 1 },
      })
      .resize(size, size, { fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 1 } })
  }
  return out.png().toBuffer()
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true })
  await sharp(SOURCE).metadata().then((m) => console.log("source:", m.width, "x", m.height, m.format))

  for (const size of [192, 512]) {
    const icon = await square(SOURCE, size)
    fs.writeFileSync(path.join(OUT_DIR, `icon-${size}.png`), icon)
    const mask = await square(SOURCE, size, { maskable: true })
    fs.writeFileSync(path.join(OUT_DIR, `maskable-${size}.png`), mask)
    console.log(`written icon-${size}.png (${icon.length} bytes), maskable-${size}.png (${mask.length} bytes)`)
  }

  const apple = await sharp(SOURCE).resize(180, 180, { fit: "cover", position: "centre" }).png().toBuffer()
  fs.writeFileSync(path.join(OUT_DIR, "apple-touch-icon.png"), apple)
  console.log(`written apple-touch-icon.png (${apple.length} bytes)`)

  // Also export a 144px favicon-style PNG for good measure
  const fav = await sharp(SOURCE).resize(144, 144, { fit: "cover", position: "centre" }).png().toBuffer()
  fs.writeFileSync(path.join(OUT_DIR, "favicon-144.png"), fav)
  console.log(`written favicon-144.png (${fav.length} bytes)`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})