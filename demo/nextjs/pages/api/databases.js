import { databases } from '../../lib/calls'

export default async function handler(req, res) {
  req['pinpoint.metric.uri-template'] = '/api/databases'
  res.status(200).json(await databases())
}
