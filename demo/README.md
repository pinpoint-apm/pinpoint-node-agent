# Calls between the demo apps

The Express, Koa and Next.js demo apps call each other and MySQL, Redis and MongoDB, so one request can make a transaction across three apps.

| App | Folder | Port | MySQL | Redis | MongoDB |
|---|---|---|---|---|---|
| Express | `express` | 3000 | mysql2 | ioredis | mongodb |
| Koa | `koa-example` | 1234 | mysql | redis | mongodb |
| Next.js | `nextjs` | 3002 | mysql2 | redis | mongodb |

## Routes

Next.js serves each route under `/api`, such as `/api/databases`.

| Route | What the app does |
|---|---|
| `/databases` | queries MySQL, sets and gets a Redis key, finds a MongoDB document |
| `/downstream` | answers with the `pinpoint-*` headers it received |
| `/downstream-throw` | throws, answers 500 |
| `/call-<app>` | calls `/databases` of that app and answers with its status and body |
| `/call-<app>-throw` | calls `/downstream-throw` of that app and answers with its status and body |
| `/call-both` | calls `/databases` of both other apps at the same time |
| `/chain` | Express and Koa only: calls its databases, then `/chain` of Koa from Express, `/databases` of Next.js from Koa |

Each app calls one app with `http.request()` and the other with `fetch()`:

| Caller | `http.request()` to | `fetch()` to |
|---|---|---|
| Express | Koa | Next.js |
| Koa | Next.js | Express |
| Next.js | Express | Koa |

## Start

1. Databases: `docker compose up -d` in this folder starts MySQL, PostgreSQL, Redis and MongoDB. The apps connect to them with `DEMO_MYSQL_URL`, `DEMO_PG_URL`, `DEMO_REDIS_URL` and `DEMO_MONGODB_URL`, which default to the ports of `docker-compose.yml`.
2. Agent: `npm link` in the pinpoint-node-agent checkout to run.
3. Apps: `npm link pinpoint-node-agent` in each app folder. It installs the other dependencies too, so `npm install` is not needed; run `npm link pinpoint-node-agent` again after an `npm install`.
4. Settings: each app reads the agent settings from `.env` in its folder: `PINPOINT_COLLECTOR_IP`, `PINPOINT_SERVICE_NAME` and `PINPOINT_APPLICATION_NAME`, one application name per app.
5. Run: `npm start` in `express` and `koa-example`; `npm run build`, then `npm start` in `nextjs`.

## Requests

```bash
curl http://localhost:3000/chain
curl http://localhost:3000/call-koa
curl http://localhost:1234/call-express-throw
curl http://localhost:3002/api/call-both
```

Load for a memory check: `wrk` on each app's main routes, plus the error routes every 5 seconds.

```bash
wrk -t2 -c2 -d30m http://localhost:3000/chain
wrk -t2 -c2 -d30m http://localhost:1234/call-express
wrk -t2 -c2 -d30m http://localhost:3002/api/call-both
while true; do curl -s -o /dev/null http://localhost:3000/call-nextjs-throw; sleep 5; done
```
