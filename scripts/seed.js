const { execSync } = require("child_process")
const path = require("path")

// This script uses ts-node to run a TypeScript seed file
// Usage: node scripts/seed.js

const seedPath = path.join(__dirname, "seed.ts")
execSync(`npx tsx "${seedPath}"`, { stdio: "inherit", cwd: path.join(__dirname, "..") })
