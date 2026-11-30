import { express, httpRequest, send } from '../../lib/calls'

export default async function handler(req, res) {
  req['pinpoint.metric.uri-template'] = '/api/call-express-throw'
  send(res, await httpRequest(`${express}/downstream-throw`))
}
