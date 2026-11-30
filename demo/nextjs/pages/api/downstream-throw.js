export default function handler(req) {
  req['pinpoint.metric.uri-template'] = '/api/downstream-throw'
  throw new Error('demo nextjs downstream throws')
}
