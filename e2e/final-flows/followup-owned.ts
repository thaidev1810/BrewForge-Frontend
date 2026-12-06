import { expect, type Page } from '@playwright/test'
import fs from 'node:fs'
import ts from 'typescript'
import process from 'node:process'
import { api, approvedApiUrls } from './harness.js'

export async function safeWrites(page: Page) {
  expect(process.env.E2E_ALLOW_BUSINESS_WRITES).toBe('true')
  if (process.env.E2E_USE_ISOLATED_HOST === 'true') {
    const system = await (await fetch(approvedApiUrls()[0] + '/system/info')).json()
    expect(system.environment).toBe('Testing'); expect(system.ready).toBe(true)
    return // Host factory replaces mail/push/model senders; no real providers are called.
  }
  expect((await api(page, 'Notifications.PushConfig')).data.enabled).toBe(false)
  let email: Record<string, unknown> = {}
  for (const name of ['appsettings.json', 'appsettings.Development.json', 'appsettings.Local.json']) {
    const path = '../backend/src/BrewForge.Api/' + name
    if (fs.existsSync(path)) email = { ...email, ...(ts.parseConfigFileTextToJson(path, fs.readFileSync(path, 'utf8')).config?.Email ?? {}) }
  }
  expect(Boolean(email.From && (email.Host || email.PickupDirectory))).toBe(false)
  expect(Object.keys(process.env).some(k => /^(Email|Push)__/.test(k))).toBe(false)
}

export async function ownProduct(admin: Page, specialist: Page, rd: Page, trainer: Page, ids: Record<string, number>, prefix: string, runId: string, save: () => void) {
  const key = (name: string) => prefix + name
  if (!ids[key('Ingredient')]) {
    const made = await api(admin, 'Ingredients.Create', {}, { ingredientCode: 'FU' + Date.now().toString(36).toUpperCase(), name: runId + ' ' + prefix, unit: 'g', shelfLifeHours: 1 })
    expect(made.ok).toBe(true); ids[key('Ingredient')] = Number(made.data.id); save()
  }
  if (!ids[key('Recipe')]) {
    const made = await api(specialist, 'Recipes.Create', {}, { recipeCode: 'FR' + Date.now().toString(36).toUpperCase(), name: runId + ' ' + prefix, category: 'TEA', origin: 'NEW' })
    expect(made.ok).toBe(true); ids[key('Recipe')] = Number(made.data.id); save()
  }
  if (!ids[key('Version')]) { const made = await api(specialist, 'Recipes.CreateVersion', { id: ids[key('Recipe')] }, {}); expect(made.ok).toBe(true); ids[key('Version')] = Number(made.data.id); save() }
  const params = { id: ids[key('Version')] }, version = await api(specialist, 'RecipeVersions.Get', params)
  if (version.data.state !== 'RELEASED') {
    const updated = await api(specialist, 'RecipeVersions.Update', params, { steps: [{ stepOrder: 1, actionText: runId + ' mix manually', techniqueGate: 'Mix evenly', durationSeconds: 30, ingredients: [{ ingredientId: ids[key('Ingredient')], quantity: 1, unit: 'g' }], dependsOn: [] }] })
    expect(updated.ok).toBe(true); expect((await api(specialist, 'RecipeVersions.Validate', params)).data.passed).toBe(true)
    expect((await api(specialist, 'RecipeVersions.Submit', params)).ok).toBe(true)
    expect((await api(rd, 'RecipeVersions.Review', params, { decisions: (updated.data.steps as { id: number }[]).map(step => ({ stepId: step.id, action: 'ACCEPT' })) })).ok).toBe(true)
    expect((await api(rd, 'RecipeVersions.Release', params)).ok).toBe(true)
  }
  if (!ids[key('Course')]) { const made = await api(trainer, 'Courses.Create', {}, { title: runId + ' ' + prefix, courseType: 'PRODUCT', recipeVersionId: ids[key('Version')] }); expect(made.ok).toBe(true); ids[key('Course')] = Number(made.data.id); save() }
  const courseId = ids[key('Course')], course = await api(trainer, 'Courses.Get', { id: courseId })
  if (course.data.state === 'DRAFT') {
    const questions = (await api(trainer, 'Courses.ListQuestions', { id: courseId })).data as unknown as { courseModuleId: number }[]
    for (const m of course.data.modules as { id: number; source: string; lessons: { id: number; title: string }[] }[]) {
      if (m.source !== 'GENERATED') {
        expect((await api(trainer, 'CourseModules.Update', { id: m.id }, { durationMinutes: 1 })).ok).toBe(true)
        for (const lesson of m.lessons) expect((await api(trainer, 'Lessons.Update', { id: lesson.id }, { title: lesson.title, content: 'Synthetic technical test. Mix evenly by hand.' })).ok).toBe(true)
        if (!m.lessons.length) expect((await api(trainer, 'CourseModules.AddLesson', { id: m.id }, { title: 'Synthetic technical exercise', content: 'Clean the work surface and mix evenly.' })).ok).toBe(true)
      }
      if (!questions.some(q => q.courseModuleId === m.id)) expect((await api(trainer, 'Courses.AddQuestion', { id: courseId }, { courseModuleId: m.id, questionText: 'What should be cleaned?', options: [{ key: 'A', text: 'Work surface' }, { key: 'B', text: 'Nothing' }], correctOption: 'A' })).ok).toBe(true)
    }
    expect((await api(trainer, 'Courses.Submit', { id: courseId })).ok).toBe(true)
  }
  if ((await api(trainer, 'Courses.Get', { id: courseId })).data.state === 'PENDING_APPROVAL') expect((await api(rd, 'Courses.Approve', { id: courseId })).ok).toBe(true)
  expect((await api(trainer, 'Courses.Get', { id: courseId })).data.state).toBe('PUBLISHED')
  return { courseId: ids[key('Course')], versionId: ids[key('Version')], ingredientId: ids[key('Ingredient')], recipeId: ids[key('Recipe')] }
}
