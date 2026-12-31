# Changelog
All notable changes to Pinpoint Node.js agent will be documented in this file.

## [2.1.0] - Unreleased
### Added
- [[#660](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/660)] AgentInfo sends the Node.js options and the installed runtime packages
  - `PINPOINT_APP_INFO`: set `false` to turn it off
  - `PINPOINT_APP_ROOT`: the directory with the app `package.json`

### Fixed
- [[#636](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/636)] A failed `pg` `client.query()` without a callback records its error; the SQL and bind values are recorded for a query without a callback and for a query config object
- [[#636](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/636)] `mysql`, `mysql2` and `pg` bind values are separated by `, `, so a `null` bind value keeps its place in Pinpoint Web
- [[#650](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/650)] `mysql`, `mysql2` and `pg` bind values are limited as in the Java agent: 64 characters for each value and 1024 characters for a query
- [[#690](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/690)] The error of a Koa route handler is recorded on its Asynchronous Invocation instead of `Router.get`
- [[#689](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/689)] A request whose client disconnects before the response ends is sent to the collector and no longer stays in the active requests ([Thanks @demonguyj](https://github.com/demonguyj))

## [2.0.0] - 2026-11-30
### Added
- [[#527](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/527)] Pinpoint v4 agent identification, the new default. It requires Collector 4.0; set `collector.protocolVersion` / `PINPOINT_PROTOCOL_VERSION` to `v3` for older collectors.
  - `serviceName` / `PINPOINT_SERVICE_NAME` is required
  - The agent ID is always generated; `agentName` defaults to it
  - `applicationName` up to 254 characters
- [[#560](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/560)] `serviceName` / `PINPOINT_SERVICE_NAME` must be 3 to 254 characters
- [[#522](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/522)] New Inspector system information
  - Heap max is the V8 heap size limit, and Non-Heap shows external memory
  - GC count and time: major GC as old GC, minor GC as new GC; opt in with `features.gcStats` / `PINPOINT_FEATURES_GC_STATS` set to `true`
  - System CPU is no longer 0
  - Open File Descriptor on Linux; opt in with `features.fileDescriptorStats` / `PINPOINT_FEATURES_FILE_DESCRIPTOR_STATS` set to `true`
  - AgentInfo sends the Node.js version as `vmVersion`
- [[#576](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/576)] Inspector Transactions Per Second and Response Time charts
- [[#609](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/609)] Error Analysis supports `AggregateError`
- [[#562](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/562)] Span batches are sent gzip-compressed; set `collector.span.compression` / `PINPOINT_SPAN_COMPRESSION` to `none` to turn it off
- [[#563](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/563)] URI stats are sent gzip-compressed; set `collector.stats.compression` / `PINPOINT_STATS_COMPRESSION` to `none` to turn it off

### Changed
- [[#561](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/561)] Send spans with the unary `SendSpanBatch` RPC; requires Collector 3.1.0 or later. Tune with `collector.span` / `PINPOINT_SPAN_BATCH_SIZE`, `PINPOINT_SPAN_DEADLINE_MILLIS` and `PINPOINT_SPAN_MAX_REQUESTS`
- [[#563](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/563)] `pinpoint-config.json` groups the collector settings by collector service: `collector.spanPort`, `collector.statPort` and `collector.tcpPort` are now `collector.span.port`, `collector.stats.port` and `collector.agent.port`; see [Migrating `pinpoint-config.json` to v2.0](README.md#migrating-pinpoint-configjson-to-v20)
- [[#532](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/532)] Require Node.js 22 or later; Node.js 18 and 20 are no longer supported
- [[#607](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/607)] Functional tests for the Pinpoint v4 headers

### Removed
- [[#637](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/637)] `SpanRecorderEnricher` from `pinpoint-node-agent/uri-stats`
- [[#561](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/561)] The `SendSpan` gRPC stream
- [[#531](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/531)] `PINPOINT_SERVICE_TYPE` and json `applicationServiceType`; the application service type is always NODE (1400)

### Fixed
- [[#647](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/647)] A `mysql` or `mysql2` `pool.query()` records one `MYSQL_EXECUTE_QUERY` span event, so the MySQL link counts one call; the SQL is on the `PoolConnection.query` that runs it
- [[#641](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/641)] Record the database name of a `mysql` or `mysql2` pool or connection created from a connection URI
- [[#626](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/626)] Record the request path of a `fetch()` call in the URL of its span event
- [[#637](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/637)] Express route and middleware handlers and Koa route handlers run in their own Asynchronous Invocation, so the calls a handler makes after an `await` stay under its route
  - The URI template of a route in an Express sub-app or in a Koa router that another route dispatches to is recorded for URI stats
- [[#627](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/627)] Record the error of a failed `mysql`, `mysql2` or `pg` query on the Asynchronous Invocation of its callback and in Error Analysis
  - Error Analysis counts an error once in a trace when it is recorded again, or recorded as the cause of another error
- [[#632](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/632)] A disabled agent no longer connects to the collector
- [[#573](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/573)] `features.statsMonitoring` set to `false` stops sending Inspector stats
- [[#537](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/537)] Do not mark a client disconnect before the response ends as an error (errorCode 1); restores the 1.3.x behavior ([Thanks @chanmo-kim](https://github.com/chanmo-kim))
- [[#544](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/544)] Trace `mysql2/promise` `createConnection`, `createPool` and `createPoolCluster` on mysql2 3.11.5 and later
- [[#581](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/581)] Do not throw when recording an exception with error analysis disabled
- [[#604](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/604)] Send ExceptionMetaData for exceptions recorded in async child traces, such as a failed `fetch()`
- [[#610](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/610)] Record the exception and send the async child trace when an outgoing `http.request()` or `https.request()` fails with an error before a response
- [[#553](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/553)] The agent's gRPC connections and calls no longer keep a request's trace, or the stores of other AsyncLocalStorage instances such as the Next.js request store, in memory
- [[#609](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/609)] Error Analysis shows the file and line of Node built-in module frames, no longer reads the lines of a multi-line message as frames, and keeps the name and message of errors without a stack

### Security
- [[#528](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/528)] Bump `@grpc/grpc-js` to `^1.14.6` to resolve **CVE-2026-101916** and **CVE-2026-101915**, and the transitive `protobufjs` to `7.6.6` to resolve **CVE-2026-59877**

## [1.4.4] - 2026-10-21
### Security
- [[#543](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/543)] Bump `@grpc/grpc-js` to `^1.14.5` to address CVE-2026-101916 and CVE-2026-101915, and refresh `protobufjs` to address CVE-2026-59877

### Fixed
- [[#538](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/538)] Do not mark a client disconnect before the response ends as an error (errorCode 1); restores the 1.3.x behavior ([Thanks @chanmo-kim](https://github.com/chanmo-kim))
- [[#545](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/545)] Trace `mysql2/promise` `createConnection`, `createPool` and `createPoolCluster` on mysql2 3.11.5 and later

## [1.4.3] - 2026-06-11
### Security
- [[#517](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/517)] Bump `@grpc/grpc-js` to `^1.14.4` to resolve **CVE-2026-41242** in the transitive `protobufjs` dependency (`7.5.3` → `7.6.3`, via `@grpc/proto-loader@0.8.1`) ([Thanks @youngseo-choi](https://github.com/youngseo-choi))

## [1.4.2] - 2026-04-03
### Added
- [[#507](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/507)] Add `servicetype` to gRPC metadata headers, matching Java agent's `Header.SERVICE_TYPE_KEY`

## [1.4.1] - 2026-03-31
### Fixed
- [[#505](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/505)] Fix `UNKNOWN_DATABASE` shown for MySQL `pool.getConnection` → `connection.query` path

### Changed
- [[#478](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/478)] Documented `pinpoint-config.json` format changes for migration to v1.4. See the [migration guide](https://github.com/pinpoint-apm/pinpoint-node-agent/blob/1.4.1/README.md#migrating-pinpoint-configjson-to-v14) for details.

### Improvements
- [[#477](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/477)] Refactored enricher system — `AgentBuilder` now assembles all dependencies and injects into `TraceContext`
- [[#498](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/498)] Extracted `ParsingResultFactory` to decouple SQL metadata from global config
- [[#500](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/500)] Extracted `CompositeTraceCompletionEnricher` to encapsulate trace completion lifecycle

## [1.4.0] - 2026-03-25
### Fixed
- [[#474](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/474)] Replace external `end-of-stream` dependency with Node.js built-in `stream.finished()`.

### Added
- [[#398](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/398)] [Error Analysis](https://pinpoint-apm.gitbook.io/pinpoint/documents/error_analysis) — Collect exception stack traces and send to Pinpoint collector for error analysis. Supports `Error.cause` chain traversal (`maxDepth` default: 10). Configure via `features.errorAnalysis` in `pinpoint-config.json` or `PINPOINT_FEATURES_ERROR_ANALYSIS`, `PINPOINT_FEATURES_ERROR_ANALYSIS_MAX_DEPTH` [environment variables](https://github.com/pinpoint-apm/pinpoint-node-agent?tab=readme-ov-file#environment-variables).

    <img width="800" alt="Error Analysis" src="https://github.com/user-attachments/assets/366786ad-8635-4cfc-8dae-4e8ba9e4a811" />

- [[#403](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/403)] [URI Stats](https://pinpoint-apm.gitbook.io/pinpoint/documents/uri_statistics) — Collect URI pattern statistics per request. Configure via `features.uriStats` in `pinpoint-config.json` or `PINPOINT_FEATURES_URI_STATS`, `PINPOINT_FEATURES_URI_STATS_USE_USER_INPUT` [environment variables](https://github.com/pinpoint-apm/pinpoint-node-agent?tab=readme-ov-file#environment-variables).

    <img width="800" alt="URI Statistics" src="https://github.com/user-attachments/assets/7c13567d-c334-4e43-bab6-e6f18579f9cc" />

  **Custom URI template example:**
  ```javascript
  const handler = function(req, res) {
    req['pinpoint.metric.uri-template'] = '/user/input/uri/from/pages'
    res.status(200).json({ name: 'custom-uri' })
  }
  ```

### Changed
- [[#406](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/406)] Improved `pinpoint-config.json` discovery. The agent now searches the directory of the application entry point (`require.main.filename`) first and then falls back to the current working directory (`process.cwd()`). This makes `node -r pinpoint-node-agent` and PM2/Next.js boot scripts predictable without extra flags.

- [[#404](https://github.com/pinpoint-apm/pinpoint-node-agent/pull/405)] Config is now built via `ConfigBuilder` and injected (no global singleton)

  ```javascript
  const { ConfigBuilder } = require('pinpoint-node-agent/lib/config-builder')
  const config = new ConfigBuilder().build()

  // pass the Config instance into AgentBuilder
  const { AgentBuilder } = require('pinpoint-node-agent')
  const agent = new AgentBuilder().setConfig(config).build()
  ```

  **Example:**
  ```bash
  my-service/
  ├─ package.json
  ├─ server.js             # entry script -> searched first
  └─ pinpoint-config.json  # picked up automatically in v1.4.0+
  ```

  When running from another folder, place `pinpoint-config.json` in the execution directory or provide settings via environment variables.


## [1.3.0] - 2025-11-03
### Added
- [[#352](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/352)] **PINPOINT_LOGGER_LEVELS Environment Variable**: Added support for configuring log levels dynamically through environment variables using comma-separated key=value pairs

  **Environment Variable Example:**
  ```bash
  export PINPOINT_LOGGER_LEVELS="default-logger=WARN,.debug-appender=DEBUG,grpc.debug-appender=INFO"
  ```

  **Usage Example:**
  ```javascript
  const log = require('pinpoint-node-agent/lib/utils/log/logger')
  const { LogBuilder } = require('pinpoint-node-agent/lib/utils/log/log-builder')

  const debugAppender = {
    name: 'debug-appender',
    debug: (msg) => console.log(`[DEBUG] ${msg}`),
    info: (msg) => console.log(`[INFO] ${msg}`),
    warn: (msg) => console.log(`[WARN] ${msg}`),
    error: (msg) => console.log(`[ERROR] ${msg}`)
  }

  const grpcLogger = log.getLogger(
    new LogBuilder('grpc')
      .setConfig(config)
      .addAppender(debugAppender)
      .build()
  )

  grpcLogger.debug('This message level is controlled by env var')
  ```

  - **Hierarchical precedence**: specific appender > global appender > appender default > logger default
  - **Supports all log levels**: TRACE, DEBUG, INFO, WARN, ERROR, SILENT

## [1.2.0] - 2025-08-01
### Added
- [[#344](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/344)] **Express 5 Support**: Extended version compatibility to support Express 5.x (>=4.0.0 <6)
  - Native async/await route handlers support with improved error handling
  - Automatic Promise error catching without manual try/catch blocks
  - Enhanced testing infrastructure with npm aliases for multi-version Express testing (express4/express5)

  **Express 5 Async/Await Example:**
  ```javascript
  const express = require('express')
  const app = express()

  // Express 5: Native async/await support with automatic error handling
  app.get('/users/:id', async (req, res) => {
    // No try/catch needed - Express 5 automatically catches Promise rejections
    const user = await getUserFromDatabase(req.params.id) // May throw/reject
    const profile = await getUserProfile(user.id)         // May throw/reject

    res.json({ user, profile })
  })

  // Express 4: Required manual error handling
  app.get('/users-old/:id', (req, res, next) => {
    getUserFromDatabase(req.params.id)
      .then(user => getUserProfile(user.id))
      .then(profile => res.json({ user, profile }))
      .catch(next) // Manual error handling required
  })

  async function getUserFromDatabase(id) {
    if (!id) throw new Error('User ID required')
    return { id, name: 'User ' + id }
  }

  async function getUserProfile(id) {
    return { preferences: 'dark-mode', notifications: true }
  }
  ```

### Changed
- [[#346](https://github.com/pinpoint-apm/pinpoint-node-agent/pull/346)] [[#337](https://github.com/pinpoint-apm/pinpoint-node-agent/pull/337)] **require-in-the-middle Package Upgrade**: Updated require-in-the-middle to support hooking modules within packages for enhanced instrumentation capabilities

## [1.1] - 2025-06-18
### Added
- [#321] Support Postgresql by [sjstyle](https://github.com/sjstyle)

## [1.0.1] - 2025-05-23
### Added
- [[#319](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/319)] Add support for custom error status code configuration

### ⚠️ Breaking Changes
In unsupported web frameworks such as Next.js App Router, HTTP responses with status code 500 may not appear in scatter charts. You can customizing HTTP error status code.

## [1.0.0] - 2025-05-22
### Added
- [[#214](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/214)] Support Active Request

    <img width="611" alt="Image" src="https://github.com/user-attachments/assets/d3c3c02e-2e0f-461e-a958-0e68fbd92442" />
- [[#290](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/290)] Added support for displaying the Agent Name in the Inspector.  The Agent Name, configurable via the `PINPOINT_AGENT_NAME` environment variable, is now visible within the Inspector. This allows for easier identification and management of individual agents within the Pinpoint system.

    <img width="611" alt="Image" src="https://github.com/user-attachments/assets/8022baa4-8b38-4553-9c12-88de17bc8f22" />
- [[#265](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/265)] Support MongoDB
- [[#216](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/216)] [Fetch API with Undici in Node.js](https://nodejs.org/en/learn/getting-started/fetch)
   * Since the Undici library requires Node.js >=20.18.1, please ensure your application’s Node.js version is compatible before adopting fetch or undici.
- [[#317](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/317)] Warning message Warning: Collector returned 13 INTERNAL error. Too much Span data may be sent. Try increasing PINPOINT_SAMPLING_RATE to reduce traffic.

### Fixed
- [[#291](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/291)] Resolved an issue where the Pinpoint Node Agent would occasionally disappear from the Inspector. This fix ensures that the Agent remains consistently visible in the Inspector.
- [[#303](https://github.com/pinpoint-apm/pinpoint-node-agent/pull/303)] fix: fix remote address fn ([Thanks @YangJonghun](https://github.com/YangJonghun))
- [[#309](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/309)]PINPOINT_TRACE_EXCLUSION_URL_PATTERN not respected

### ⚠️ Breaking Changes
- **The Pinpoint Node.js Agent can use Node above v18 or higher updated**: The minimum required Node.js version has been updated from `v14` to `v18`. The Node.js fetch API now includes a version check. If the Node.js runtime version is below v18, an error will be thrown to prevent unsupported usage.
- **AgentId no longer required**: The `AgentId` field is now optional. If an `AgentId` is not provided, it will be automatically generated. This change may affect systems or scripts that previously relied on manually setting the `AgentId`.
- **Agent Name Added**: The `Agent Name` field is now a new optional configuration and can be set as a user-defined value with a maximum length of 255 characters. Developer can optionally use the pod name or any other identifier as the Agent Name. Ensure that your configuration aligns with this new behavior.
- Added a waring message when the PINPOINT_SAMPLING_RATE is set too low, causing excessive span data to be sent to the collector. If the collector cannot handle the data and return an error to Pinpoint Node agent, a warning is now logged advising users to increase the PINPOINT_SAMPLING_RATE.

## [0.8.7] - 2025-03-14
### Added
- [[#290](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/290)] Added support for displaying the Agent Name in the Inspector.  The Agent Name, configurable via the `PINPOINT_AGENT_NAME` environment variable, is now visible within the Inspector. This allows for easier identification and management of individual agents within the Pinpoint system.

    <img width="611" alt="Image" src="https://github.com/user-attachments/assets/8022baa4-8b38-4553-9c12-88de17bc8f22" />

### Fixed
- [[#291](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/291)] Resolved an issue where the Pinpoint Node Agent would occasionally disappear from the Inspector. This fix ensures that the Agent remains consistently visible in the Inspector.

### ⚠️ Breaking Changes
- **The Pinpoint Node.js Agent can use Node above v14 or higher updated**: The minimum required Node.js version has been updated from `v10` to `v14`. This change was made because the CI environment no longer supports testing on Node.js `v10` and `v12`. As a result, compatibility with these older versions cannot be guaranteed. Please ensure your environment is running Node.js `v14` or higher.
- **AgentId no longer required**: The `AgentId` field is now optional. If an `AgentId` is not provided, it will be automatically generated. This change may affect systems or scripts that previously relied on manually setting the `AgentId`.
- **Agent Name Added**: The `Agent Name` field is now a new optional configuration and can be set as a user-defined value with a maximum length of 255 characters. Developer can optionally use the pod name or any other identifier as the Agent Name. Ensure that your configuration aligns with this new behavior.

## [0.8.6] - 2024-07-17
### Changed
- [[#193](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/193)] Update gRPC version v1.11.0 from v1.2.3
### Fixed
- [[#200](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/200)] Fix package.json error
### Removed
- [[#200](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/200)] Remove no needs resolutions for semver
- [[#200](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/200)] Remove no needed files in npm published package
- [[#195](https://github.com/pinpoint-apm/pinpoint-node-agent/issues/195)] Remove no used modules mysql, mysql2 syntax errors below v0.9

## [0.8.5] - 2024-05-13
### Fixed
- #190 Remove JSON.stringify on Info Logger

## [0.8.4] - 2024-05-03
### Changed
- #186 Change error log level to info log

## [0.9.0] - 2024-04-30
### Added
- #86 Express with method name
- #155 SQL UID
- #140 AsyncLocalStorage above node@16.4
- #150 location and filename and linenumber
- #87 HTTP param
### Fixed
- #101 Nested Async call
- #171 Fix DisableTrace outgoing request HTTP header

## [0.8.3] - 2021-11-19
### Fixed
- #93 Fix Agent ID length validator

## [0.8.2] - 2021-05-10
### Fixed
- #73 fix require.main undefined error by webpack and node -r pinpoint-node-agent

## [0.8.1] - 2021-04-30
### Fixed
- #63 Fix ERR_STREAM_WRITE_AFTER_END on Node v14
- #67 gRPC client side and Bidirectional streams highWaterMark guard

### Added
- #70 gRPC client side stream deadline configuration

## [0.8.0] - 2021-03-15
### Added
- #49 Retry unary stream(requestAgentInfo, requestApiMetaData and requestStringMetaData)
- #35 Remove find-node-modules
- #40 Github action

### Changed
- #33 Transition to gRPC Pure JavaScript Client

### Fixed
- #34 urijs npm audit security report

## [0.7.2] - 2021-01-05
### Fixed
- #27 Fix gRPC client side streaming memory leak
- #28 Fix security alert CVE-2020-28168
- #21 Fix a npm audit security report

## [0.7.1] - 2020-11-13
### Added
- #17 Support Ant style excludeurl
### Fixed
- #12 Fix app crash without callback function in redis instrumentation module(by @wormslab)
- #14 If it detects that the app is using core-js v2.4 or lower, disable the function using the v8 module.

## [0.7.0-rc.0] - 2020-10-16
### Added
- Implementation Outgoing request header 'pinpoint-sampled' "s0"
- Support Pinpoint-SpanID, Pinpoint-pSpanID gRPC long type

### Fixed
- Could not be traced when requesting outgoing request from JVM server to Node server
- Fixed no agent Data
- Fixed no needs that the spantrunk is transmitted to the collector.

## [0.6.2] - 2020-7-20
### Fixed
- Fix Ping stream close a bug
- Fix that the Inspector shutdown server status icon was exposed.

## [0.6.1] - 2020-7-02
### Fixed
- Fix TypeError: c.toArray is not a function error in mongodb-core hook module

## [0.6.0] - 2020-6-26
### Added
- docker env auto detection
### Changed
- The protocol that connects with the Collector has been changed from Thrift to gRPC.
- The agent version refers to the value of Package.json.
### Breaking Changes
- Agents with versions lower than 0.6.0 have a bug in which the server list is not exposed after 30 minutes in the container environment. Servers using the container environment should be upgraded to 0.6.0 or higher.

## [0.5.2] - 2020-6-03
### Added
- Pinpoint ping feature implementation
### Fixed
- Fixed agent version from package.json
### Breaking Changes
- Fixed a bug where the server list was not displayed in the Inspector when container=true because Pinpoint Ping was not implemented.

## [0.5.1] - 2020-5-27
### Fixed
- Disable Active thread count default configuration
- Fixed incoming trace sampling bug

## [0.5.0] - 2020-5-21
### Added
- Support async hook outgoing request in HTTPS module

### Fixed
- Fixed the endpoint and destinationId of SpanEvent were missing
- Fixed a compatibility bug with network matrix in PM2 and Sentry
- Fixed wrong outgoing request annotations type
- Fixed redis module call stack depth and wrong get data

## [0.0.16] - 2019-11-12
### Changed
- Node.js varabiles of environment variables convert to number, boolean, string types #85
