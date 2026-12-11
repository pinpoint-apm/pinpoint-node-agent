/**
 * Pinpoint Node.js Agent
 * Copyright 2020-present NAVER Corp.
 * Apache License v2.0
 */

'use strict'

const { valueOfBoolean } = require('../support/env-utils')

class AppInfoConfig {
    isEnabled() {
        return true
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
        const appInfo = valueOfBoolean('PINPOINT_APP_INFO') ?? this.config?.features?.appInfo
        return appInfo === false ? new DisableAppInfoConfig() : new AppInfoConfig()
    }
}

module.exports = { AppInfoConfigBuilder }
