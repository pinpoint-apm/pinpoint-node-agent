/**
 * Pinpoint Node.js Agent
 * Copyright 2020-present NAVER Corp.
 * Apache License v2.0
 */

const test = require('tape')
const { AgentInfoBuilder } = require('../../lib/agent-info/agent-info')
const { AppInfoBuilder } = require('../../lib/agent-info/app-info')
const { AppInfoConfigBuilder } = require('../../lib/agent-info/app-info-config-builder')
const { ConfigBuilder } = require('../../lib/config-builder')

const generatedAgentIdPattern = /^[A-Za-z0-9_-]{22}$/

test('Should initialize agent', function (t) {
  t.plan(1)

  t.equal(new AgentInfoBuilder(buildConfig({}), '1700000000000').build().agentVersion, '2.1.0', 'agent version from package.json')
})

test('json applicationServiceType and PINPOINT_SERVICE_TYPE are ignored and AgentInfo is NODE 1400', (t) => {
  process.env.PINPOINT_SERVICE_TYPE = '1600'
  const config = buildConfig({ applicationName: 'appName', serviceName: 'serviceName', applicationServiceType: 1500 })
  delete process.env.PINPOINT_SERVICE_TYPE

  t.equal(new AgentInfoBuilder(config, '1700000000000').build().getApplicationServiceType(), 1400, 'AgentInfo applicationServiceType is NODE 1400')
  t.end()
})

test('AgentInfo carries the final names, ids and container of Config', (t) => {
  process.env.KUBERNETES_SERVICE_HOST = 'aaa'
  const config = buildConfig({ applicationName: 'appName', serviceName: 'serviceName' })
  delete process.env.KUBERNETES_SERVICE_HOST

  const agentInfo = new AgentInfoBuilder(config, '1700000000000').build()
  t.match(agentInfo.getAgentId(), generatedAgentIdPattern, 'agentId is the generated v4 agentId')
  t.equal(agentInfo.getAgentId(), config.agentId, 'agentId is the Config agentId')
  t.equal(agentInfo.getAgentName(), config.agentId, 'agentName falls back to agentId')
  t.equal(agentInfo.getApplicationName(), 'appName', 'applicationName')
  t.true(agentInfo.container, 'container')
  t.equal(agentInfo.getAgentStartTime(), '1700000000000', 'agentStartTime is the given agentStartTime')

  const pAgentInfo = agentInfo.toProtocolBuffer()
  t.equal(pAgentInfo.getServicetype(), 1400, 'PAgentInfo.serviceType is NODE 1400')
  t.equal(pAgentInfo.getPid(), process.pid, 'PAgentInfo.pid is process.pid')
  t.equal(pAgentInfo.getVmversion(), process.versions.node, 'PAgentInfo.vmVersion is process.versions.node')
  t.true(pAgentInfo.getContainer(), 'PAgentInfo.container')
  t.false(pAgentInfo.hasServermetadata(), 'PAgentInfo has no serverMetaData')
  t.end()
})

test('AgentInfo cloned with AppInfo carries the Node.js version, options and platform as serverMetaData', async (t) => {
  const nodeOptions = process.env.NODE_OPTIONS
  process.env.NODE_OPTIONS = '--max-old-space-size=512'
  t.teardown(() => {
    if (nodeOptions === undefined) {
      delete process.env.NODE_OPTIONS
    } else {
      process.env.NODE_OPTIONS = nodeOptions
    }
  })
  const config = buildConfig({ applicationName: 'appName', serviceName: 'serviceName' })

  const agentInfo = new AgentInfoBuilder(config, '1700000000000').build()

  const building = new AppInfoBuilder(new AppInfoConfigBuilder(config).build()).build()
  process.env.NODE_OPTIONS = '--enable-source-maps'
  const agentInfoWithAppInfo = agentInfo.cloneWithAppInfo(await building)
  t.deepEqual({ ...agentInfoWithAppInfo, appInfo: undefined }, { ...agentInfo, appInfo: undefined }, 'the clone keeps every field of the AgentInfo')
  t.false(agentInfo.toProtocolBuffer().hasServermetadata(), 'the AgentInfo stays without serverMetaData')
  const pServerMetaData = agentInfoWithAppInfo.toProtocolBuffer().getServermetadata()
  t.equal(pServerMetaData.getServerinfo(), `Node.js ${process.version}`, 'serverInfo is the Node.js version')
  t.deepEqual(pServerMetaData.getVmargList(), [...process.execArgv, 'NODE_OPTIONS=--max-old-space-size=512'], 'vmArg is process.execArgv and NODE_OPTIONS when build() is called, before the app changes NODE_OPTIONS')
  t.equal(pServerMetaData.getServiceinfoList()[0].getServicename(), `Node.js (${process.platform}, ${process.arch})`, 'serviceName is the Node.js platform and arch')
  t.end()
})

function buildConfig(json) {
  return new ConfigBuilder(json).setUserDefinedJson({}).build()
}
