import { test } from 'node:test'
import assert from 'node:assert/strict'
import { taskPriority, taskStatus } from '../lib/task-values.ts'

test('existing English task values remain unchanged', () => {
  for (const value of ['low','medium','high']) assert.equal(taskPriority(value), value)
  for (const value of ['pending','in-progress','completed','deferred']) assert.equal(taskStatus(value), value)
})
test('legacy Arabic priorities and statuses stay semantically correct', () => {
  assert.deepEqual(['منخفضة','متوسطة','عالية'].map(taskPriority), ['low','medium','high'])
  assert.deepEqual(['بانتظار','منجزة','مؤجلة'].map(taskStatus), ['pending','completed','deferred'])
})
