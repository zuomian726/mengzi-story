'use strict'
const path = require('node:path')
const { spawnSync } = require('node:child_process')
const suite = ['simtest.js', 'check-wx.cjs', 'i18n.cjs', 'team-test.cjs', 'horde-test.cjs', 'recovery-test.cjs', 'sustain-test.cjs', 'objective-test.cjs', 'endless-test.cjs', 'endless-waves.cjs', 'durability.cjs']
for (const test of suite) {
  console.log('▶',test)
  const child = spawnSync(process.execPath,[path.join(__dirname,test),path.resolve(__dirname,'../Mengzi-WeChat')],{stdio:'inherit'})
  if (child.status !== 0) process.exit(child.status || 1)
}
console.log('All',suite.length,'suites passed')
