import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { deckFromJsx } from './from-jsx.js'
import { DeckLoadError } from './errors.js'
import { normalizeDeck } from './normalize.js'
import type { DeckDefinition } from './types.js'

export interface LoadedDeck {
  deck: DeckDefinition
  file: string
  directory: string
}

const CANDIDATES = ['deck.tsx', 'deck.json', 'presentation.tsx', 'presentation.json']

export async function resolveDeckFile(fileOrDirectory = 'deck.tsx'): Promise<string> {
  const target = path.resolve(fileOrDirectory)
  try {
    const stats = await fs.stat(target)
    if (!stats.isDirectory()) return target
  } catch {
    return target
  }
  for (const name of CANDIDATES) {
    const candidate = path.join(target, name)
    try {
      if ((await fs.stat(candidate)).isFile()) return candidate
    } catch {
      // Try the next conventional entry point.
    }
  }
  throw new DeckLoadError(`No deck found in ${target}. Expected ${CANDIDATES.join(', ')}.`, target)
}

async function importTsx(file: string): Promise<unknown> {
  const { tsImport } = await import('tsx/esm/api')
  const url = pathToFileURL(file).href
  const loaded = await tsImport(url, import.meta.url)
  let result = loaded.default
  if (typeof result === 'function') result = await result({})
  return result
}

export async function loadDeck(fileOrDirectory = 'deck.tsx'): Promise<LoadedDeck> {
  const file = await resolveDeckFile(fileOrDirectory)
  const extension = path.extname(file).toLowerCase()
  try {
    let deck: DeckDefinition
    if (extension === '.json') {
      deck = normalizeDeck(JSON.parse(await fs.readFile(file, 'utf8')))
    } else if (extension === '.tsx' || extension === '.ts' || extension === '.jsx' || extension === '.js' || extension === '.mjs') {
      const exported = await importTsx(file)
      deck = deckFromJsx(exported)
    } else {
      throw new Error(`Unsupported deck file extension "${extension}". Use .tsx or .json.`)
    }
    return { deck, file, directory: path.dirname(file) }
  } catch (error) {
    if (error instanceof DeckLoadError) throw error
    const message = error instanceof Error ? error.message : String(error)
    throw new DeckLoadError(`Could not load ${file}: ${message}`, file, error)
  }
}
