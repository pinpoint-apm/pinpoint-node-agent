# QA baseline scenarios

Every QA runs these scenarios on Express, Koa and Next.js, and reports each expected value as
matched or not. The expected values are what Pinpoint Web shows when the agent works correctly,
on Node.js 22.

## Apps

`apps/` holds the apps. Their dependencies resolve from the repository's `node_modules`.

| File | Role |
|---|---|
| `apps/calls.js` | the calls every route makes: outgoing HTTP, databases, other apps |
| `apps/express.js` | Express, `app.get(path, handler)`, then an error-handling middleware that answers 500 |
| `apps/koa.js` | Koa, `koa-router` `router.get(path, handler)` |
| `apps/nextjs/` | Next.js, one Pages Router API route per path, so each path starts with `/api` |
| `apps/target.js` | the server the outgoing calls reach, without the agent; answers `ok` |
| `apps/grpc-proxy.js` | an HTTP/2 proxy between the agent and the collector span or stat port, without the agent; logs grpc-encoding, the compressed flag and the bytes of each message and each request, and on SIGTERM the bytes per request and per minute of each RPC; with `--reject-gzip` it answers gzip requests UNIMPLEMENTED "Can't find decompressor for gzip" |

Environment of every app:

| Variable | Value |
|---|---|
| `EXPRESS_PORT`, `KOA_PORT`, `NEXTJS_PORT` | the port of each app; every app reads all three to call the others |
| `TARGET_PORT` | the port of `apps/target.js` |
| `CLOSED_PORT` | a port nothing listens on |
| `QA_MYSQL_URL`, `QA_PG_URL`, `QA_REDIS_URL`, `QA_MONGODB_URL` | connection URLs of the databases |
| `GRPC_PROXY_PORT`, `GRPC_PROXY_COLLECTOR`, `GRPC_PROXY_TCP_PORTS` | `apps/grpc-proxy.js` only: its port, the collector span or stat address `host:port`, and the other collector ports it forwards as is; the app's `PINPOINT_COLLECTOR_IP` is `127.0.0.1` and `PINPOINT_COLLECTOR_SPAN_PORT` or `PINPOINT_COLLECTOR_STAT_PORT` is `GRPC_PROXY_PORT` |

Start them:

1. Databases from the images in `test/support/shared-containers.js` (`mysql:8.0.31`,
   `postgres:13`, `redis:7.2`, `mongo:6.0.1`), with `test/fixtures/db/mysql.sql` and
   `test/fixtures/db/postgresql.sql` as init scripts, database `test`.
2. `node apps/target.js`
3. `node -r <worktree>/index.js apps/express.js` and `apps/koa.js`
4. In `apps/nextjs`: `next build`, then `next start -p $NEXTJS_PORT` with
   `NODE_OPTIONS="-r <worktree>/index.js"`. Use the `next` of the repository's `node_modules`.
5. `GET /ready` on each app (`/api/ready` on Next.js). It opens the database connections; its
   transaction is setup, not a scenario.

Send one `GET` per path, a second apart.

## Call tree rows

The route row sits between the root and every call the route makes, the calls after an `await`
included:

- Express: `Router.get` (EXPRESS), then `Asynchronous Invocation` (ASYNC)
- Koa: `Router.get` (KOA), then `Asynchronous Invocation` (ASYNC)
- Next.js: no route row; the calls sit under the root

Pinpoint Web removes an `Asynchronous Invocation` with no row and no error under it from a complete
transaction, so the route row of a handler that makes no call is `Router.get` alone.

An error that a Koa handler throws is on the `Asynchronous Invocation` of its `Router.get`.

An outgoing HTTP call is three rows, the same for `http.request()` and `fetch()`:

```text
http.request  (ASYNC_HTTP_CLIENT)
  Asynchronous Invocation  (ASYNC)
    GET  <host:port><path>, http.status.code <status>
```

## Calls between apps

Each app calls the other two, one with `http.request()` and one with `fetch()`:

| Caller | `http.request()` to | `fetch()` to |
|---|---|---|
| Express | Koa | Next.js |
| Koa | Next.js | Express |
| Next.js | Express | Koa |

`/call-<app>` calls `/downstream` of that app, `/call-<app>-throw` calls `/downstream-throw`, and
the caller answers with the status and body it got. `/downstream` answers with the `Pinpoint-*`
headers it received.

The other calls between apps:

| Caller path | What the caller does | What the called app does |
|---|---|---|
| `/call-both` | calls `/downstream` of both other apps at the same time with `Promise.all` | answers |
| `/call-<app>-then-throw` | calls `/downstream`, then throws; Express passes the error to `next()` | answers |
| `/call-<app>-fetch-fail` | calls `/downstream-fetch-fail` | `fetch()` to `CLOSED_PORT`, answers 502 |
| `/call-<app>-abort` | calls `/downstream-slow` and aborts after 100 ms, answers 502 | answers after 1 s |
| `/call-<app>-databases` | calls `/downstream-databases` | runs the queries of scenarios 7, 9, 14 and 8 in that order, answers 200 |

## Scenarios

### 1. Outgoing HTTP calls

```text
1. A route that calls http.request() and gets a response
   request  GET /http-request-ok
   expect   transaction list  1 row, URL /http-request-ok, no error mark
            call tree         Node Server Process  /http-request-ok, http.status.code 200
                                <route row>
                                  http.request  (ASYNC_HTTP_CLIENT)
                                    Asynchronous Invocation  (ASYNC)
                                      GET  127.0.0.1:TARGET_PORT/, http.status.code 200
            Error Analysis    no error

2. A route that calls fetch() and gets a response
   request  GET /fetch-ok
   expect   the same rows as scenario 1, with URL /fetch-ok

3. A route whose http.request() fails
   request  GET /http-request-closed-port
   expect   transaction list  1 row, URL /http-request-closed-port, error mark
            call tree         Node Server Process  /http-request-closed-port, http.status.code 502
                                <route row>
                                  http.request  (ASYNC_HTTP_CLIENT)
                                    Asynchronous Invocation  (ASYNC)
                                      GET  127.0.0.1:CLOSED_PORT/, error
                                        Error: connect ECONNREFUSED 127.0.0.1:CLOSED_PORT
            Error Analysis    1 error, class Error, message connect ECONNREFUSED 127.0.0.1:CLOSED_PORT,
                              URI template /http-request-closed-port (Next.js: null)

4. A route whose fetch() fails
   request  GET /fetch-closed-port
   expect   the same rows as scenario 3, with URL and URI template /fetch-closed-port
            (Next.js: null)

5. A route whose http.request() to localhost fails on every address
   request  GET /http-request-localhost-closed-port
   expect   transaction list  1 row, URL /http-request-localhost-closed-port, error mark
            call tree         Node Server Process  /http-request-localhost-closed-port, http.status.code 502
                                <route row>
                                  http.request  (ASYNC_HTTP_CLIENT)
                                    Asynchronous Invocation  (ASYNC)
                                      GET  localhost:CLOSED_PORT/, error
                                        AggregateError [ECONNREFUSED]: (Next.js: AggregateError:)
            Error Analysis    3 errors, URI template /http-request-localhost-closed-port (Next.js: null):
                              class AggregateError, empty message, first stack trace line
                              internalConnectMultiple in node:net with its line number
                              class Error, message connect ECONNREFUSED ::1:CLOSED_PORT
                              class Error, message connect ECONNREFUSED 127.0.0.1:CLOSED_PORT

6. A route whose fetch() to localhost fails on every address
   request  GET /fetch-localhost-closed-port
   expect   the same rows as scenario 5, with URL and URI template /fetch-localhost-closed-port
            (Next.js: null)
```

### 2. Database calls

```text
7. A route that queries MySQL with mysql2
   request  GET /mysql2
   expect   transaction list  1 row, URL /mysql2, no error mark
            call tree         Node Server Process  /mysql2, http.status.code 200
                                <route row>
                                  Pool.query  (MYSQL)
                                    Pool.getConnection  (MYSQL)
                                      Asynchronous Invocation  (ASYNC)
                                        PoolConnection.query  (MYSQL), SQL SELECT id, name FROM member WHERE id = ?,
                                                              SQL-BindValue a
            Error Analysis    no error

8. A route whose MySQL query fails
   request  GET /mysql2-error
   expect   transaction list  1 row, URL /mysql2-error, error mark
            call tree         Node Server Process  /mysql2-error, http.status.code 500
                                <route row>
                                  Pool.query  (MYSQL)
                                    Pool.getConnection  (MYSQL)
                                      Asynchronous Invocation  (ASYNC)
                                        PoolConnection.query  (MYSQL), SQL SELECT id FROM no_such_table
                                    Asynchronous Invocation  (ASYNC), error
                                      Error: Table 'test.no_such_table' doesn't exist
            Error Analysis    1 error, class Error, message Table 'test.no_such_table' doesn't exist,
                              URI template /mysql2-error (Next.js: null)

9. A route that queries PostgreSQL
   request  GET /pg
   expect   transaction list  1 row, URL /pg, no error mark
            call tree         Node Server Process  /pg, http.status.code 200
                                <route row>
                                  Client.query  (POSTGRESQL), SQL SELECT id, name FROM member WHERE id = $1,
                                                SQL-BindValue a
            Error Analysis    no error

10. A route whose PostgreSQL query fails
   request  GET /pg-error
   expect   transaction list  1 row, URL /pg-error, error mark
            call tree         Node Server Process  /pg-error, http.status.code 500
                                <route row>
                                  Client.query  (POSTGRESQL), SQL SELECT id FROM no_such_table
                                    Asynchronous Invocation  (ASYNC), error
                                      error: relation "no_such_table" does not exist
            Error Analysis    1 error, class error, message relation "no_such_table" does not exist,
                              URI template /pg-error (Next.js: null)

11. A route that queries PostgreSQL with client.query() and no callback
   request  GET /pg-client
   expect   the same rows as scenario 9, with URL /pg-client

12. A route whose client.query() without a callback fails
   request  GET /pg-client-error
   expect   the same rows as scenario 10, with URL and URI template /pg-client-error
            (Next.js: null)

13. A route that sets a key with redis
   request  GET /redis
   expect   transaction list  1 row, URL /redis, no error mark
            call tree         Node Server Process  /redis, http.status.code 200
                                <route row>
                                  RedisClient.set  (REDIS)

14. A route that sets a key with ioredis
   request  GET /ioredis
   expect   transaction list  1 row, URL /ioredis, no error mark
            call tree         Node Server Process  /ioredis, http.status.code 200
                                <route row>
                                  Redis.set  (REDIS)

15. A route that finds a MongoDB document
   request  GET /mongodb
   expect   transaction list  1 row, URL /mongodb, no error mark
            call tree         Node Server Process  /mongodb, http.status.code 200
                                <route row>
                                  MongoClient.find  (MONGO)

16. A route that runs fetch() and a mysql2 query at the same time
   request  GET /parallel
   expect   transaction list  1 row, URL /parallel, no error mark
            call tree         Node Server Process  /parallel, http.status.code 200
                                <route row>
                                  http.request  (ASYNC_HTTP_CLIENT)
                                    Asynchronous Invocation  (ASYNC)
                                      GET  127.0.0.1:TARGET_PORT/, http.status.code 200
                                  Pool.query  (MYSQL), the rows of scenario 7
```

### 3. Route handlers

```text
17. A route that throws
   request  GET /throw
   expect   transaction list  1 row, URL /throw, error mark
            call tree         Node Server Process  /throw, http.status.code 500
              Express           Router.get
                                Router.use  error, Error: qa route throws
              Koa               Router.get
                                  Asynchronous Invocation  (ASYNC), error
                                    Error: qa route throws
              Next.js           no rows under the root
            Error Analysis    Express, Koa: 1 error, class Error, message qa route throws,
                              URI template /throw
                              Next.js: no error

18. A route that awaits three fetch() calls in a row
   request  GET /fetch-after-await
   expect   transaction list  1 row, URL /fetch-after-await, no error mark
            call tree         Node Server Process  /fetch-after-await, http.status.code 200
                                <route row>
                                  the rows of an outgoing HTTP call to 127.0.0.1:TARGET_PORT/,
                                  three times, all under the same <route row>
            Error Analysis    no error

19. A route that calls fetch() in a setTimeout callback
   request  GET /fetch-in-timer
   expect   the same rows as scenario 2, with URL /fetch-in-timer

20. A middleware that awaits, calls fetch() and then next() (Express)
   request  GET /middleware-await
   expect   transaction list  1 row, URL /middleware-await, no error mark
            call tree         Node Server Process  /middleware-await, http.status.code 200
                                Router.use  (EXPRESS)
                                  Asynchronous Invocation  (ASYNC)
                                    the rows of an outgoing HTTP call to 127.0.0.1:TARGET_PORT/
                                Router.get  (EXPRESS)
            Error Analysis    no error

21. A route of a mounted Express sub-app (Express)
   request  GET /admin/users/1
   expect   transaction list  1 row, URL /admin/users/1, no error mark
            call tree         Node Server Process  /admin/users/1, http.status.code 200
                                Router.use  (EXPRESS)
                                  Asynchronous Invocation  (ASYNC)
                                    Router.get  (EXPRESS)
                                      Asynchronous Invocation  (ASYNC)
                                        the rows of an outgoing HTTP call to 127.0.0.1:TARGET_PORT/
            URI stats         a row /users/:id

22. A Koa route that dispatches to the routes of another router (Koa)
   request  GET /v2/users/1
   expect   transaction list  1 row, URL /v2/users/1, no error mark
            call tree         Node Server Process  /v2/users/1, http.status.code 200
                                Router.get  (KOA)
                                  Asynchronous Invocation  (ASYNC)
                                    Router.get  (KOA)
                                      Asynchronous Invocation  (ASYNC)
                                        the rows of an outgoing HTTP call to 127.0.0.1:TARGET_PORT/
            URI stats         a row /v2/(.*), the URI template of the dispatching route
```

### 4. Calls between apps

```text
23. A route that calls another app
   request  GET /call-<app> for both other apps
   expect   transaction list  2 rows with the same transaction id: the caller's /call-<app> and
                              the called app's /downstream, no error mark
            call tree         Node Server Process  /call-<app>, http.status.code 200
                                <route row>
                                  http.request  (ASYNC_HTTP_CLIENT)
                                    Asynchronous Invocation  (ASYNC)
                                      GET  127.0.0.1:<app port><app path prefix>/downstream,
                                           http.status.code 200
                                        Node Server Process  /downstream of the called app,
                                                             http.status.code 200
                                          Express, Koa: Router.get of the called app, which makes no call
            response          pinpoint-traceid = the transaction id, pinpoint-spanid = the span id of
                              /downstream, pinpoint-pspanid = the span id of /call-<app>,
                              pinpoint-flags 0, pinpoint-pappname = the caller's application name,
                              pinpoint-papptype 1400, pinpoint-pservicename = the caller's service name,
                              pinpoint-host 127.0.0.1:<app port>
            Server Map        a link from node-agent-qa to node-agent-qa

24. A route that calls another app that throws
   request  GET /call-<app>-throw for both other apps
   expect   transaction list  2 rows with the same transaction id, both with an error mark
            call tree         Node Server Process  /call-<app>-throw, http.status.code 500
                                <route row>
                                  http.request  (ASYNC_HTTP_CLIENT)
                                    Asynchronous Invocation  (ASYNC)
                                      GET  127.0.0.1:<app port><app path prefix>/downstream-throw,
                                           http.status.code 500
                                        Node Server Process  /downstream-throw, http.status.code 500
                                          the rows of scenario 17 for the called app, with the message
                                          qa downstream throws
            Error Analysis    called app Express, Koa: 1 error, class Error, message qa downstream throws,
                              URI template /downstream-throw
                              called app Next.js: no error

25. A route that calls another app with sampling off in the caller
   app      the caller with PINPOINT_SAMPLING=false, the called apps with sampling on
   request  GET /call-<app> for both other apps
   expect   transaction list  no row from the caller or the called app
            response          only pinpoint-sampled s0

26. A route that calls both other apps at the same time
   request  GET /call-both
   expect   transaction list  3 rows with the same transaction id: the caller's /call-both and
                              /downstream of each called app, no error mark
            call tree         Node Server Process  /call-both, http.status.code 200
                                <route row>
                                  the rows of scenario 23 for each called app, both under the same
                                  <route row>
            Error Analysis    no error

27. A route that throws after another app answers
   request  GET /call-<app>-then-throw for both other apps
   expect   transaction list  2 rows with the same transaction id: the caller's
                              /call-<app>-then-throw with an error mark, the called app's /downstream
                              without one
            call tree         Node Server Process  /call-<app>-then-throw, http.status.code 500
              Express           the rows of scenario 23 for the called app
                                Router.use  error, Error: qa caller throws after the call
              Koa               Router.get
                                  Asynchronous Invocation  (ASYNC), error
                                    Error: qa caller throws after the call
                                    the http.request rows of scenario 23 for the called app
              Next.js           the rows of scenario 23 for the called app, no error row
            Error Analysis    Express, Koa: 1 error on the caller, class Error,
                              message qa caller throws after the call,
                              URI template /call-<app>-then-throw
                              Next.js: no error

28. A route that calls another app whose fetch() fails
   request  GET /call-<app>-fetch-fail for both other apps
   expect   transaction list  2 rows with the same transaction id, both with an error mark
            call tree         Node Server Process  /call-<app>-fetch-fail, http.status.code 502
                                <route row>
                                  http.request  (ASYNC_HTTP_CLIENT)
                                    Asynchronous Invocation  (ASYNC)
                                      GET  127.0.0.1:<app port><app path prefix>/downstream-fetch-fail,
                                           http.status.code 502
                                        Node Server Process  /downstream-fetch-fail of the called app,
                                                             http.status.code 502
                                          the rows of scenario 4 under the called app's route row
            Error Analysis    1 error on the called app, class Error,
                              message connect ECONNREFUSED 127.0.0.1:CLOSED_PORT,
                              URI template /downstream-fetch-fail (called app Next.js: null);
                              no error on the caller

29. A route that aborts its call before another app answers
   request  GET /call-<app>-abort for both other apps
   expect   transaction list  2 rows with the same transaction id: the caller's /call-<app>-abort
                              with an error mark, about 100 ms; the called app's /downstream-slow
                              without one, about 100 ms
            call tree         Node Server Process  /call-<app>-abort, http.status.code 502
                                <route row>
                                  http.request  (ASYNC_HTTP_CLIENT)
                                    Asynchronous Invocation  (ASYNC)
                                      GET  127.0.0.1:<app port><app path prefix>/downstream-slow, error
                                        http.request(): AbortError: The operation was aborted
                                        fetch(): TimeoutError: The operation was aborted due to timeout
                                        Node Server Process  /downstream-slow of the called app,
                                                             http.status.code 200 (Koa: 404)
            Error Analysis    1 error on the caller, URI template /call-<app>-abort (Next.js: null):
                              http.request(): class AbortError, message The operation was aborted,
                              with the cause TimeoutError
                              fetch(): class TimeoutError, message The operation was aborted due to
                              timeout
                              no error on the called app

30. A route that calls another app that queries databases
   request  GET /call-<app>-databases for both other apps
   expect   transaction list  2 rows with the same transaction id: the caller's /call-<app>-databases
                              without an error mark, the called app's /downstream-databases with one
            call tree         Node Server Process  /call-<app>-databases, http.status.code 200
                                <route row>
                                  http.request  (ASYNC_HTTP_CLIENT)
                                    Asynchronous Invocation  (ASYNC)
                                      GET  127.0.0.1:<app port><app path prefix>/downstream-databases,
                                           http.status.code 200
                                        Node Server Process  /downstream-databases of the called app,
                                                             http.status.code 200
                                          <route row>
                                            the rows of scenarios 7, 9, 14 and 8, in that order
            Error Analysis    1 error on the called app, class Error,
                              message Table 'test.no_such_table' doesn't exist,
                              URI template /downstream-databases (called app Next.js: null)
            Server Map        links from node-agent-qa to the MySQL database test, the PostgreSQL
                              database test and Redis
```

### 5. Requests from outside

```text
31. A request from an app outside Pinpoint
   request  GET /downstream with Pinpoint-TraceID qa-external-<app>^<epoch ms>^1,
            Pinpoint-SpanID 1111111111, Pinpoint-pSpanID 2222222222, Pinpoint-Flags 0,
            Pinpoint-pAppName qa-external, Pinpoint-pAppType 1000,
            Pinpoint-pServiceName qa-external-service, Pinpoint-Host 127.0.0.1:<app port>
   expect   transaction list  1 row, URL /downstream, transaction id = the Pinpoint-TraceID,
                              span id 1111111111
            call tree         Unknown  No Agent Data
                                Node Server Process  /downstream, http.status.code 200
                                  <route row>

32. A request with sampling off from the caller
   request  GET /downstream with Pinpoint-Sampled s0
   expect   transaction list  no row
```

### 6. Sampling

```text
33. Sampling off
   app      PINPOINT_SAMPLING=false
   request  GET /http-request-ok, /fetch-closed-port, /throw, /mysql2
   expect   transaction list  no row from the agent
            agent list        the agent is listed
```

### 7. URI stats

```text
34. URI stats with the default settings
   app      default settings: URI stats on, uriStats.httpMethod off, uriStats.useUserInput on
   request  GET /fetch-ok, then /user-input-uri, which sets the URI template /user/input/uri
   expect   URI stats         Express, Koa: a row /fetch-ok and a row /user/input/uri, no HTTP method
                              Next.js: a row /user/input/uri; no row for /api/fetch-ok

35. URI stats with the HTTP method
   app      PINPOINT_FEATURES_URI_STATS_HTTP_METHOD=true
   request  GET /fetch-ok
   expect   URI stats         Express, Koa: a row /fetch-ok with the HTTP method GET
                              Next.js: no row

36. URI stats without the user input
   app      PINPOINT_FEATURES_URI_STATS_USE_USER_INPUT=false
   request  GET /user-input-uri
   expect   URI stats         Express, Koa: a row /user-input-uri, the route URI template
                              Next.js: no row

37. URI stats off
   app      PINPOINT_FEATURES_URI_STATS=false
   request  GET /fetch-ok, then /user-input-uri
   expect   URI stats         no row from the app
```

### 8. Query summary

```text
38. Query summary off, the default
   app      default settings, the run of scenarios 1-32
   request  the query routes of scenarios 7 to 12 and 16
   expect   query summary     no query of the application in that run

39. Query summary on
   app      query summary on, started fresh
   request  GET /ready, then /mysql2, /mysql2-error, /pg, /parallel once each
   expect   query summary     grouped by query, the count for each app:
                              SELECT id, name FROM member WHERE id = ?   2 (/mysql2 and /parallel)
                              SELECT id, name FROM member WHERE id = $1  1
                              SELECT id FROM no_such_table               1
                              SELECT ?                                   2 (the SELECT 1 of /ready on
                                                                           mysql2 and pg)
            Server Map        the link from node-agent-qa to the MySQL database test counts 4 calls
                              for each app: the SELECT 1 of /ready, /mysql2, /mysql2-error and /parallel
```

### 9. Span batch compression

Run on one app, Express, when the change touches span sending or upgrades `@grpc/grpc-js`;
optional at release QA.

```text
40. Span batches with gzip, the default
   app      default settings; the span port goes through apps/grpc-proxy.js
   request  GET /fetch-ok 100 times
   expect   grpc proxy        every SendSpanBatch request has grpc-encoding gzip and compressed 1
            grpc proxy        bytes per SendSpanBatch request below scenario 41
            call tree         the rows of scenario 2

41. Span batches without compression
   app      PINPOINT_SPAN_COMPRESSION=none; the span port goes through apps/grpc-proxy.js
   request  GET /fetch-ok 100 times
   expect   grpc proxy        every SendSpanBatch request has grpc-encoding identity and compressed 0
            call tree         the rows of scenario 2

42. A collector without a gzip decompressor
   app      default settings; the span port goes through apps/grpc-proxy.js --reject-gzip
   request  GET /fetch-ok 30 times
   expect   grpc proxy        the first gzip requests rejected, then every request grpc-encoding identity
            agent log         one warning: The collector does not accept gzip span batches
                              (Can't find decompressor for gzip), so they are sent uncompressed from now on.
                              no warning: Collector 3.1.0 or later is required
            transaction list  a row for each request sent after the fallback
```

### 10. URI stats compression

Run on one app, Express, when the change touches stat sending or upgrades `@grpc/grpc-js`;
optional at release QA.

```text
43. URI stats with gzip, the default
   app      default settings; the stat port goes through apps/grpc-proxy.js
   request  GET each of these 15 paths 10 times, then wait 2 minutes:
            /fetch-ok, /http-request-ok, /fetch-closed-port, /http-request-closed-port,
            /fetch-localhost-closed-port, /http-request-localhost-closed-port, /throw,
            /fetch-after-await, /fetch-in-timer, /user-input-uri, /admin/users/7,
            /middleware-await, /downstream, /downstream-throw, /downstream-fetch-fail
   expect   grpc proxy        two SendAgentStat streams: one with grpc-encoding gzip whose messages
                              have compressed 1 (URI stats), one with grpc-encoding identity whose
                              messages have compressed 0 (agent stats)
            grpc proxy        bytes of the URI stats messages below scenario 44
            URI stats         15 rows with 10 requests each
            Inspector         CPU and heap charts for the minutes of the run

44. URI stats without compression
   app      PINPOINT_STATS_COMPRESSION=none; the stat port goes through apps/grpc-proxy.js
   request  the requests of scenario 43
   expect   grpc proxy        both SendAgentStat streams have grpc-encoding identity, every message compressed 0
            URI stats         15 rows with 10 requests each

45. A collector without a gzip decompressor
   app      default settings; the stat port goes through apps/grpc-proxy.js --reject-gzip
   request  GET /fetch-ok 30 times, wait 40 seconds, GET /fetch-ok 30 times, then wait 1 minute
   expect   grpc proxy        the first gzip stream rejected, then the URI stats stream reopened with grpc-encoding identity
            agent log         one warning: The collector does not accept gzip stats streams
                              (Can't find decompressor for gzip), so they are sent uncompressed from now on.
            URI stats         a row /fetch-ok with the 30 requests sent after the fallback; the snapshot of the
                              first 30 requests went on the rejected stream
            Inspector         CPU and heap charts keep arriving after the fallback
```

### 11. Server metadata

```text
46. Node.js version and options
   app      default settings, started as in Apps
   request  none
   expect   Inspector         the Service Type popover of the agent shows
                              Server Info: Node.js and the version of node -v
                              Arguments: Express, Koa: -r and <worktree>/index.js
                                         Next.js: NODE_OPTIONS=-r <worktree>/index.js

47. Server metadata off
   app      PINPOINT_APP_INFO=false
   request  none
   expect   Inspector         no Service Type popover for the agent

48. App dependencies
   app      default settings, started as in Apps
   request  none
   expect   Inspector         the Service Type popover of the agent shows
                              Services: Node.js (<platform>, <arch>) with name@version of each
                              package npm ls --omit=dev --all lists in the working directory of
                              the app, without the packages linked outside that directory and
                              the packages installed only as peerDependencies
```

### 12. Long bind values

```text
49. A route that inserts 10,000 members with one mysql2 query
   request  GET /mysql2-bulk-insert
   expect   transaction list  1 row, URL /mysql2-bulk-insert, no error mark
            call tree         the rows of scenario 7, with
                              SQL            INSERT INTO member (id, name) VALUES ?
                                             ON DUPLICATE KEY UPDATE name = VALUES(name)
                              SQL-BindValue  a1, name1, a2, name2, ... , a80, name80, a81, ...(20000)

50. A route that queries PostgreSQL with a 2000-character value and a list of 200 ids
   request  GET /pg-long-bind-values
   expect   transaction list  1 row, URL /pg-long-bind-values, no error mark
            call tree         the rows of scenario 9, with
                              SQL            SELECT id FROM member WHERE name = $1 OR id = ANY($2)
                              SQL-BindValue  64 x, then ...(2000), a1, a2, ... , a176, a177, ...(201)
```

### 13. Client disconnects

```text
51. A client that cancels a file download
   request  GET /download, the client closes the connection after the first bytes
   expect   transaction list  1 row, URL /download, no error mark
            call tree         Node Server Process  /download, http.status.code 200
                                Express, Koa: Router.get
            Error Analysis    no error
            Inspector         Active Trace back to 0
```
