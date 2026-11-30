import { express, httpRequest, send } from '../../lib/calls'

export default async function handler(req, res) {
  req['pinpoint.metric.uri-template'] = '/api/call-express'
  send(res, await httpRequest(`${express}/databases`))
}
