import http from 'http'
import mysql from 'mysql2/promise'
import redis from 'redis'
import { MongoClient } from 'mongodb'

export const express = 'http://localhost:3000'
export const koa = 'http://localhost:1234'

// Created on the first request, so that next build loading the API routes opens no connection.
let clients

export async function databases() {
  clients ??= {
    mysqlPool: mysql.createPool(process.env.DEMO_MYSQL_URL || 'mysql://root:demo@localhost:13306/test'),
    redisClient: redis.createClient(process.env.DEMO_REDIS_URL || 'redis://localhost:16379'),
    mongodb: new MongoClient(process.env.DEMO_MONGODB_URL || 'mongodb://localhost:17017'),
  }
  const { mysqlPool, redisClient, mongodb } = clients
  await mysqlPool.query('SELECT id, name FROM member WHERE id = ?', ['a'])
  await new Promise((resolve, reject) => {
    redisClient.set('demo-nextjs', 'value', (error) => error ? reject(error) : resolve())
  })
  await new Promise((resolve, reject) => {
    redisClient.get('demo-nextjs', (error) => error ? reject(error) : resolve())
  })
  await mongodb.db('test').collection('member').findOne({ id: 'a' })
  return { databases: 'ok' }
}

export function pinpointHeaders(headers) {
  return Object.fromEntries(Object.entries(headers).filter(([name]) => name.startsWith('pinpoint-')))
}

export function httpRequest(url) {
  return new Promise((resolve, reject) => {
    http.request(url, (res) => {
      let body = ''
      res.setEncoding('utf8')
      res.on('data', (chunk) => body += chunk)
      res.on('end', () => resolve({ status: res.statusCode, body }))
    }).on('error', reject).end()
  })
}

export async function fetchGet(url) {
  const res = await fetch(url)
  return { status: res.status, body: await res.text() }
}

export function send(res, answer) {
  res.status(answer.status).send(answer.body)
}
