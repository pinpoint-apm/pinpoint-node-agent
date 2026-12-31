'use strict'

const fs = require('node:fs')

module.exports = (req, res) => {
    fs.createReadStream(process.execPath).pipe(res)
}
