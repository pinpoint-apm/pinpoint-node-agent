import { koa, fetchGet, send } from '../../lib/calls'

export default async function handler(req, res) {
  req['pinpoint.metric.uri-template'] = '/api/call-koa'
  send(res, await fetchGet(`${koa}/databases`))
}
