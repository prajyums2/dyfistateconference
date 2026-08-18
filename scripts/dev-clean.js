// Clears .next so a fresh Turbopack dev session won't hit the leftover
// Windows "junction point ... The file exists (os error 80)" panic.
import { rmSync } from "node:fs"
import { join } from "node:path"

const target = join(process.cwd(), ".next")
try {
  rmSync(target, { recursive: true, force: true })
} catch (e) {
  console.error("Could not clear .next:", e)
  process.exit(1)
}
console.log("Cleared .next")