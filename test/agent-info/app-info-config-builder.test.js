/**
 * Pinpoint Node.js Agent
 * Copyright 2020-present NAVER Corp.
 * Apache License v2.0
 */

const test = require('tape')
const { ConfigBuilder } = require('../../lib/config-builder')
const { AppInfoConfigBuilder } = require('../../lib/agent-info/app-info-config-builder')

test('app info is enabled by default and reads the app root from features.appInfo.root', (t) => {
    const config = new ConfigBuilder().setDefaultJson(require('../../lib/pinpoint-config-default.json')).build()

    const appInfoConfig = new AppInfoConfigBuilder(config).build()
    t.true(appInfoConfig.isEnabled(), 'features.appInfo.enabled defaults to true')
    t.equal(appInfoConfig.getRoot(), process.cwd(), 'features.appInfo.root defaults to process.cwd()')

    const configWithRoot = new ConfigBuilder().setDefaultJson(require('../../lib/pinpoint-config-default.json')).setUserDefinedJson({ features: { appInfo: { root: '/opt/app' } } }).build()
    const appInfoConfigWithRoot = new AppInfoConfigBuilder(configWithRoot).build()
    t.true(appInfoConfigWithRoot.isEnabled(), 'features.appInfo with only root stays enabled')
    t.equal(appInfoConfigWithRoot.getRoot(), '/opt/app', 'features.appInfo.root sets the app root')
    t.end()
})

test('PINPOINT_APP_INFO=false disables app info', (t) => {
    process.env.PINPOINT_APP_INFO = 'false'
    t.teardown(() => delete process.env.PINPOINT_APP_INFO)
    const config = new ConfigBuilder().setDefaultJson(require('../../lib/pinpoint-config-default.json')).build()

    t.false(new AppInfoConfigBuilder(config).build().isEnabled(), 'app info is disabled')
    t.end()
})

test('PINPOINT_APP_INFO and PINPOINT_APP_ROOT take precedence over features.appInfo.enabled and features.appInfo.root', (t) => {
    process.env.PINPOINT_APP_INFO = 'true'
    process.env.PINPOINT_APP_ROOT = '/srv/app'
    t.teardown(() => {
        delete process.env.PINPOINT_APP_INFO
        delete process.env.PINPOINT_APP_ROOT
    })
    const config = new ConfigBuilder().setDefaultJson(require('../../lib/pinpoint-config-default.json')).setUserDefinedJson({ features: { appInfo: { enabled: false, root: '/opt/app' } } }).build()

    const appInfoConfig = new AppInfoConfigBuilder(config).build()
    t.true(appInfoConfig.isEnabled(), 'PINPOINT_APP_INFO=true enables app info over features.appInfo.enabled false')
    t.equal(appInfoConfig.getRoot(), '/srv/app', 'PINPOINT_APP_ROOT is used over features.appInfo.root')
    t.end()
})
