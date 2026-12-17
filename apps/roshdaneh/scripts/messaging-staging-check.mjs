#!/usr/bin/env node
const base = process.env.CENTRIFUGO_STAGING_URL || 'http://127.0.0.1:8801'
let response
for (let attempt = 0; attempt < 10; attempt++) {
  try { response = await fetch(base + '/health'); break } catch (error) {
    if (attempt === 9) throw error
    await new Promise(resolve => setTimeout(resolve, 500))
  }
}
if (!response.ok) throw new Error('health returned ' + response.status)
const health = await response.text()
const metrics = await fetch(base + '/metrics')
if (!metrics.ok) throw new Error('metrics returned ' + metrics.status)
const body = await metrics.text()
if (!body.includes('centrifugo_')) throw new Error('Centrifugo metrics marker missing')
console.log(JSON.stringify({ base, health, metrics: 'available' }))

