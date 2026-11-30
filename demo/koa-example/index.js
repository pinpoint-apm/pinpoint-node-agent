'use strict'

require('pinpoint-node-agent')
const http = require('http')
const Koa = require('koa')
const Router = require('koa-router')
const mysql = require('mysql')
const redis = require('redis')
const { MongoClient } = require('mongodb')

const mysqlPool = mysql.createPool(process.env.DEMO_MYSQL_URL || 'mysql://root:demo@localhost:13306/test')
const redisClient = redis.createClient(process.env.DEMO_REDIS_URL || 'redis://localhost:16379')
const mongodb = new MongoClient(process.env.DEMO_MONGODB_URL || 'mongodb://localhost:17017')

const express = 'http://localhost:3000'
const nextjs = 'http://localhost:3002/api'

const app = new Koa()
const router = new Router()

router.get('/', (ctx) => {
    ctx.body = 'Hello World'
})

router.get('/databases', async (ctx) => {
    ctx.body = await databases()
})

router.get('/downstream', (ctx) => {
    ctx.body = pinpointHeaders(ctx.headers)
})

router.get('/downstream-throw', () => {
    throw new Error('demo koa downstream throws')
})

router.get('/call-nextjs', async (ctx) => {
    send(ctx, await httpRequest(`${nextjs}/databases`))
})

router.get('/call-nextjs-throw', async (ctx) => {
    send(ctx, await httpRequest(`${nextjs}/downstream-throw`))
})

router.get('/call-express', async (ctx) => {
    send(ctx, await fetchGet(`${express}/databases`))
})

router.get('/call-express-throw', async (ctx) => {
    send(ctx, await fetchGet(`${express}/downstream-throw`))
})

router.get('/call-both', async (ctx) => {
    const [nextjsAnswer, expressAnswer] = await Promise.all([httpRequest(`${nextjs}/databases`), fetchGet(`${express}/databases`)])
    ctx.body = { nextjs: nextjsAnswer.status, express: expressAnswer.status }
})

router.get('/chain', async (ctx) => {
    await databases()
    send(ctx, await httpRequest(`${nextjs}/databases`))
})

app
    .use(router.routes())
    .use(router.allowedMethods())

app.listen(1234)

async function databases() {
    await new Promise((resolve, reject) => {
        mysqlPool.query('SELECT id, name FROM member WHERE id = ?', ['a'], (error) => error ? reject(error) : resolve())
    })
    await new Promise((resolve, reject) => {
        redisClient.set('demo-koa', 'value', (error) => error ? reject(error) : resolve())
    })
    await new Promise((resolve, reject) => {
        redisClient.get('demo-koa', (error) => error ? reject(error) : resolve())
    })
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

function send(ctx, answer) {
    ctx.status = answer.status
    ctx.body = answer.body
}
