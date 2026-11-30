import { express, koa, httpRequest, fetchGet } from '../../lib/calls'

export default async function handler(req, res) {
  req['pinpoint.metric.uri-template'] = '/api/call-both'
  const [expressAnswer, koaAnswer] = await Promise.all([httpRequest(`${express}/databases`), fetchGet(`${koa}/databases`)])
  res.status(200).json({ express: expressAnswer.status, koa: koaAnswer.status })
}
