/**
 * Pinpoint Node.js Agent
 * Copyright 2020-present NAVER Corp.
 * Apache License v2.0
 */

// Runs in its own process: Agent.shutdown() cancels the process-wide undici instrumentation
// that other test files share, so test/agent-builder.test.js starts the agent here.
// Prints NODE_OPTIONS, whether the data sender is closed and the serverMetaData of each sent AgentInfo.
const { ConfigBuilder } = require('../../lib/config-builder')
const { AgentBuilder } = require('../../lib/agent-builder')

const run = process.argv[2]
const appInfoEnabled = run !== 'app-info-off'
const config = new ConfigBuilder({ applicationName: 'appName', serviceName: 'serviceName', features: { statsMonitoring: false, appInfo: { enabled: appInfoEnabled } } }).setUserDefinedJson({}).build()
const sentData = []
let dataSenderClosed = false
const agent = new AgentBuilder(config)
    .setDataSender({ send: (data) => sentData.push(data), close: () => { dataSenderClosed = true } })
    .setLogger({ warn: () => {} })
    .disablePingScheduler()
    .disableServiceCommand()
    .build()
agent.start()
if (run === 'shutdown-at-start') {
    agent.shutdown()
}

// The app dependencies are read asynchronously, so the AgentInfos are printed when the process has nothing left to run
process.once('beforeExit', () => {
    const agentInfos = sentData.filter(data => data.isAgentInfo?.())
    process.stdout.write(JSON.stringify({
        nodeOptions: process.env.NODE_OPTIONS,
        dataSenderClosed,
        serverMetaDatas: agentInfos.map(agentInfo => agentInfo.toProtocolBuffer().toObject().servermetadata)
    }))
})
