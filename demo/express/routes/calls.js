const express = require('express')
const http = require('http')
const mysql = require('mysql2/promise')
const Redis = require('ioredis')
const { MongoClient } = require('mongodb')

const router = express.Router()
const mysqlPool = mysql.createPool(process.env.DEMO_MYSQL_URL || 'mysql://root:demo@localhost:13306/test')
const redis = new Redis(process.env.DEMO_REDIS_URL || 'redis://localhost:16379')
const mongodb = new MongoClient(process.env.DEMO_MONGODB_URL || 'mongodb://localhost:17017')

const koa = 'http://localhost:1234'
const nextjs = 'http://localhost:3002/api'

router.get('/databases', (req, res, next) => {
  databases().then((body) => res.json(body), next)
})

router.get('/downstream', (req, res) => {
  res.json(pinpointHeaders(req.headers))
})

router.get('/downstream-throw', () => {
  throw new Error('demo express downstream throws')
})

router.get('/call-koa', (req, res, next) => {
  httpRequest(`${koa}/databases`).then((answer) => send(res, answer), next)
})

router.get('/call-koa-throw', (req, res, next) => {
  httpRequest(`${koa}/downstream-throw`).then((answer) => send(res, answer), next)
})

router.get('/call-nextjs', (req, res, next) => {
  fetchGet(`${nextjs}/databases`).then((answer) => send(res, answer), next)
})

router.get('/call-nextjs-throw', (req, res, next) => {
  fetchGet(`${nextjs}/downstream-throw`).then((answer) => send(res, answer), next)
})

router.get('/call-both', (req, res, next) => {
  Promise.all([httpRequest(`${koa}/databases`), fetchGet(`${nextjs}/databases`)])
    .then(([koaAnswer, nextjsAnswer]) => res.json({ koa: koaAnswer.status, nextjs: nextjsAnswer.status }), next)
})

router.get('/chain', (req, res, next) => {
  databases()
    .then(() => httpRequest(`${koa}/chain`))
    .then((answer) => send(res, answer), next)
})

async function databases() {
  await mysqlPool.query('SELECT id, name FROM member WHERE id = ?', ['a'])
  await redis.set('demo-express', 'value')
  await redis.get('demo-express')
  await mongodb.db('test').collection('member').findOne({ id: 'a' })
  return { databases: 'ok' }
}

function pinpointHeaders(headers) {
  return Object.fromEntries(Object.entries(headers).filter(([name]) => name.startsWith('pinpoint-')))
}

function httpRequest(url) {
  return new Promise((resolve, reject) => {
    http.request(url, (res) => {
      let body = ''
      res.setEncoding('utf8')
      res.on('data', (chunk) => body += chunk)
      res.on('end', () => resolve({ status: res.statusCode, body }))
    }).on('error', reject).end()
  })
}

async function fetchGet(url) {
  const res = await fetch(url)
  return { status: res.status, body: await res.text() }
}

function send(res, answer) {
  res.status(answer.status).send(answer.body)
}

module.exports = router
