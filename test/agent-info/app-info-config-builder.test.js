/**
 * Pinpoint Node.js Agent
 * Copyright 2020-present NAVER Corp.
 * Apache License v2.0
 */

const test = require('tape')
const { ConfigBuilder } = require('../../lib/config-builder')
const { AppInfoConfigBuilder } = require('../../lib/agent-info/app-info-config-builder')

test('app info is enabled by default', (t) => {
    const config = new ConfigBuilder().setDefaultJson(require('../../lib/pinpoint-config-default.json')).build()

    t.true(new AppInfoConfigBuilder(config).build().isEnabled(), 'features.appInfo defaults to true')
    t.end()
})

test('PINPOINT_APP_INFO=false disables app info', (t) => {
    process.env.PINPOINT_APP_INFO = 'false'
    t.teardown(() => delete process.env.PINPOINT_APP_INFO)
    const config = new ConfigBuilder().setDefaultJson(require('../../lib/pinpoint-config-default.json')).build()

    t.false(new AppInfoConfigBuilder(config).build().isEnabled(), 'app info is disabled')
    t.end()
})

test('PINPOINT_APP_INFO takes precedence over features.appInfo', (t) => {
    process.env.PINPOINT_APP_INFO = 'true'
    t.teardown(() => delete process.env.PINPOINT_APP_INFO)
    const config = new ConfigBuilder().setDefaultJson(require('../../lib/pinpoint-config-default.json')).setUserDefinedJson({ features: { appInfo: false } }).build()

    t.true(new AppInfoConfigBuilder(config).build().isEnabled(), 'PINPOINT_APP_INFO=true enables app info over features.appInfo false')
    t.end()
})
