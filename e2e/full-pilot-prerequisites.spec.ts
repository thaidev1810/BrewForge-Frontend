import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import { call, dir, tag } from './inventory54.helpers.js'

test('prepare only owned pilot inputs after genuine learner qualification', async ({ request }) => {
  test.skip(process.env.E2E_FULL_UI !== 'true', 'Isolated full run only')
  for (const [namespace, stem] of [['pilot-rollout', 'pilot10feedback'], ['pilot-revise', 'pilot10rev'], ['pilot-discontinue', 'pilot10dis']]) {
    const source = JSON.parse(fs.readFileSync(`${dir}/${namespace}/pilot10feedback-fixture.json`, 'utf8'))
    const original = JSON.parse(fs.readFileSync(`${dir}/${namespace}/new-product-allocated.json`, 'utf8'))
    const recipe = await call(request, 'rdspec', '/recipes/' + source.recipeId)
    expect(recipe.name).toContain(tag())
    const version = await call(request, 'rdspec', '/recipe-versions/' + source.versionId)
    expect(version.state).toBe('RELEASED')
    const certificate = (await call(request, original.learner.username, '/me/certificates')).find((c: { recipeVersionId: number; status: string }) => c.recipeVersionId === source.versionId && c.status === 'VALID')
    expect(certificate).toBeTruthy()
    const ingredientIds = [...new Set<number>(version.steps.flatMap((s: { ingredients: { ingredientId: number }[] }) => s.ingredients.map(i => i.ingredientId)))]
    const ingredients = []
    const equipment = [...new Set<string>(version.steps.map((s: { equipmentClass: string }) => s.equipmentClass).filter(Boolean))]
    const today = new Date().toISOString().slice(0, 10), expiry = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
    for (const ingredientId of ingredientIds) {
      const ingredient = await call(request, 'rdspec', '/ingredients/' + ingredientId)
      ingredients.push({ Id: ingredient.id, Unit: ingredient.unit })
      for (const [branch, username] of [[1, 'branchmgr'], [2, 'branchmgr2']] as const) {
        const key = `fullpilot-${source.recipeId}-${branch}-${ingredientId}`
        await call(request, username, '/branch-inventory/lots', 'POST', { ingredientId, lotCode: key, quantity: 5000, unit: ingredient.unit, receivedOn: today, expiresOn: expiry, location: 'COUNTER', commandKey: key })
      }
    }
    for (const [branch, username] of [[1, 'branchmgr'], [2, 'branchmgr2']] as const) {
      const inventory = await call(request, username, '/branch-inventory')
      for (const equipmentClass of equipment) if (!inventory.assets.some((a: { equipmentClass: string; status: string }) => a.equipmentClass === equipmentClass && a.status === 'WORKING'))
        await call(request, username, '/branch-inventory/assets', 'POST', { equipmentClass, assetCode: `FP${source.recipeId}B${branch}E${equipment.indexOf(equipmentClass)}`, location: 'Owned pilot room' })
    }
    const manifest = JSON.parse(fs.readFileSync(dir + '/demo-manifest.json', 'utf8'))
    fs.writeFileSync(`${dir}/${stem}-fixture.json`, JSON.stringify({ ...source, runId: tag(), database: manifest.database, certificatePrerequisite: certificate, inputs: { Recipe: { Id: recipe.id, RecipeCode: recipe.recipeCode, Name: recipe.name }, Ingredients: ingredients, Equipment: equipment }, provenance: 'New graph; actual learner lessons, quiz, MP4 practical and certificate through production APIs/UI before materials-only setup.' }, null, 2))
  }
})
