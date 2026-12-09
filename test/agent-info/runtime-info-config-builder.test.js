/**
 * Pinpoint Node.js Agent
 * Copyright 2020-present NAVER Corp.
 * Apache License v2.0
 */

const test = require('tape')
const { ConfigBuilder } = require('../../lib/config-builder')
const { RuntimeInfoConfigBuilder } = require('../../lib/agent-info/runtime-info-config-builder')

test('runtime info is enabled by default', (t) => {
    const config = new ConfigBuilder().setDefaultJson(require('../../lib/pinpoint-config-default.json')).build()

    t.true(new RuntimeInfoConfigBuilder(config).build().isRuntimeInfoEnabled(), 'features.runtimeInfo defaults to true')
    t.end()
})

test('PINPOINT_RUNTIME_INFO=false disables runtime info', (t) => {
    process.env.PINPOINT_RUNTIME_INFO = 'false'
    t.teardown(() => delete process.env.PINPOINT_RUNTIME_INFO)
    const config = new ConfigBuilder().setDefaultJson(require('../../lib/pinpoint-config-default.json')).build()

    t.false(new RuntimeInfoConfigBuilder(config).build().isRuntimeInfoEnabled(), 'runtime info is disabled')
    t.end()
})

test('PINPOINT_RUNTIME_INFO takes precedence over features.runtimeInfo', (t) => {
    process.env.PINPOINT_RUNTIME_INFO = 'true'
    t.teardown(() => delete process.env.PINPOINT_RUNTIME_INFO)
    const config = new ConfigBuilder().setDefaultJson(require('../../lib/pinpoint-config-default.json')).setUserDefinedJson({ features: { runtimeInfo: false } }).build()

    t.true(new RuntimeInfoConfigBuilder(config).build().isRuntimeInfoEnabled(), 'PINPOINT_RUNTIME_INFO=true enables runtime info over features.runtimeInfo false')
    t.end()
})
