import { readdirSync } from 'node:fs'

const id = process.argv.splice(2, 1)[0]
const folder = readdirSync(new URL('./recipes/', import.meta.url)).find((dir) => dir.slice(0, 2) === id)
if (!folder) throw Error('Usage: node run.mjs 01|02|03|04|05 [--dry-run|--quote|--live] [inputs...]')
await import(`./recipes/${folder}/run.ts`)
