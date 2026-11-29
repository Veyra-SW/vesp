import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { MCP_TOOLS, VESP_QUICK } from '../src/mcp/index.js'

test('MCP exposes the five documented Vesp tools', () => {
  assert.deepEqual(MCP_TOOLS.map((tool) => tool.name), ['vesp_quick', 'vesp_blocks', 'vesp_motion', 'vesp_scaffold_deck', 'vesp_check'])
  assert.ok(VESP_QUICK.length < 1500)
  assert.match(VESP_QUICK, /vesp_motion/)
  assert.match(VESP_QUICK, /build-sequence/)
})

test('stdio MCP initializes and returns the compact quick reference', () => {
  const requests = [
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05' } },
    { jsonrpc: '2.0', id: 2, method: 'tools/list' },
    { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'vesp_quick', arguments: {} } },
    { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'vesp_motion', arguments: { topic: 'morph-reveal' } } },
  ].map((request) => JSON.stringify(request)).join('\n') + '\n'
  const result = spawnSync(process.execPath, ['--import', 'tsx', 'src/cli.ts', 'mcp'], {
    cwd: process.cwd(), input: requests, encoding: 'utf8', maxBuffer: 1024 * 1024,
  })
  assert.equal(result.status, 0, result.stderr)
  const replies = result.stdout.trim().split('\n').map((line) => JSON.parse(line))
  assert.equal(replies[0].result.serverInfo.name, 'vesp')
  assert.deepEqual(replies[1].result.tools.map((tool: { name: string }) => tool.name), ['vesp_quick', 'vesp_blocks', 'vesp_motion', 'vesp_scaffold_deck', 'vesp_check'])
  assert.ok(replies[2].result.content[0].text.length < 1500)
  assert.match(replies[3].result.content[0].text, /transition="morph"/)
})

test('MCP scaffold writes a clean ten-slide JSON deck', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vesp-mcp-'))
  try {
    const request = JSON.stringify({
      jsonrpc: '2.0', id: 1, method: 'tools/call',
      params: { name: 'vesp_scaffold_deck', arguments: { root, file: 'deck.json', title: 'Veyra: Design Engines' } },
    })
    const result = spawnSync(process.execPath, ['--import', 'tsx', 'src/cli.ts', 'mcp'], {
      cwd: process.cwd(), input: `${request}\n`, encoding: 'utf8', maxBuffer: 1024 * 1024,
    })
    assert.equal(result.status, 0, result.stderr)
    const reply = JSON.parse(result.stdout.trim())
    const scaffold = JSON.parse(reply.result.content[0].text)
    const deck = JSON.parse(await fs.readFile(path.join(root, 'deck.json'), 'utf8'))
    assert.equal(scaffold.created, true)
    assert.equal(deck.slides.length, 10)
    assert.equal(scaffold.report.summary.errors, 0)
    assert.equal(scaffold.report.summary.warnings, 0)
  } finally {
    await fs.rm(root, { recursive: true, force: true })
  }
})
