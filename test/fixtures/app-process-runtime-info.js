/**
 * Pinpoint Node.js Agent
 * Copyright 2020-present NAVER Corp.
 * Apache License v2.0
 */

// Runs in its own process: Agent.shutdown() cancels the process-wide undici instrumentation
// that other test files share, so test/agent-builder.test.js starts the agent here.
// Prints NODE_OPTIONS and the serverMetaData of each sent AgentInfo.
const { ConfigBuilder } = require('../../lib/config-builder')
const { AgentBuilder } = require('../../lib/agent-builder')

const runtimeInfo = process.argv[2] === 'runtime-info'
const config = new ConfigBuilder({ applicationName: 'appName', serviceName: 'serviceName', features: { statsMonitoring: false, runtimeInfo } }).setUserDefinedJson({}).build()
const sentData = []
const agent = new AgentBuilder(config)
    .setDataSender({ send: (data) => sentData.push(data), close: () => {} })
    .setLogger({ warn: () => {} })
    .disablePingScheduler()
    .disableServiceCommand()
    .build()
agent.start()
agent.shutdown()

const agentInfos = sentData.filter(data => data.isAgentInfo?.())
process.stdout.write(JSON.stringify({
    nodeOptions: process.env.NODE_OPTIONS,
    serverMetaDatas: agentInfos.map(agentInfo => agentInfo.toProtocolBuffer().toObject().servermetadata)
}))
