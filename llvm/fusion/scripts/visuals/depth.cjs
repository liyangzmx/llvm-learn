'use strict'
// Keep each chapter's additional scenes next to one another in chapter order.
const fs = require('node:fs')
const path = require('node:path')
module.exports = add => {
  const folder = path.join(__dirname, 'depth')
  for (const file of fs.readdirSync(folder).filter(f => /^\d\d\.cjs$/.test(f)).sort()) {
    require(path.join(folder, file))((chapter, ...args) => {
      if (chapter !== Number(file.slice(0, 2))) throw Error('Wrong chapter in ' + file)
      add(chapter, ...args)
    })
  }
}
