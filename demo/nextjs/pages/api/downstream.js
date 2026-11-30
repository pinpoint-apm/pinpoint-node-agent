import { pinpointHeaders } from '../../lib/calls'

export default function handler(req, res) {
  req['pinpoint.metric.uri-template'] = '/api/downstream'
  res.status(200).json(pinpointHeaders(req.headers))
}
