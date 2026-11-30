import { koa, fetchGet, send } from '../../lib/calls'

export default async function handler(req, res) {
  req['pinpoint.metric.uri-template'] = '/api/call-koa-throw'
  send(res, await fetchGet(`${koa}/downstream-throw`))
}
