const { Pool } = require('pg')

const handler = async function (req, res) {
  const pool = new Pool({ connectionString: process.env.PG_URL })
  const client = await pool.connect()
  try {
    await client.query('SELECT id FROM member WHERE id = $1', ['a'])
    await client.query('SELECT id FROM no_such_table')
    res.status(200).json({ ok: true })
  } catch (error) {
    res.status(500).json({ message: error.message })
  } finally {
    client.release()
    await pool.end()
  }
}

module.exports = handler
module.exports.default = handler
