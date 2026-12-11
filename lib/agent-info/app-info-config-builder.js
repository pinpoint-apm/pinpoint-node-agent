/**
 * Pinpoint Node.js Agent
 * Copyright 2020-present NAVER Corp.
 * Apache License v2.0
 */

'use strict'

const { valueOfBoolean, valueOfString } = require('../support/env-utils')

class AppInfoConfig {
    constructor(root) {
        this.root = root
    }

    isEnabled() {
        return true
    }

    getRoot() {
        return this.root
    }
}

class DisableAppInfoConfig {
    isEnabled() {
        return false
    }
}

class AppInfoConfigBuilder {
    constructor(config) {
        this.config = config
    }

    build() {
        const appInfo = this.config?.features?.appInfo
        const enabled = valueOfBoolean('PINPOINT_APP_INFO') ?? appInfo?.enabled
        if (enabled === false) {
            return new DisableAppInfoConfig()
        }
        return new AppInfoConfig(valueOfString('PINPOINT_APP_ROOT') || appInfo?.root || process.cwd())
    }
}

module.exports = { AppInfoConfigBuilder }
