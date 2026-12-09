/**
 * Pinpoint Node.js Agent
 * Copyright 2020-present NAVER Corp.
 * Apache License v2.0
 */

'use strict'

const { valueOfBoolean } = require('../support/env-utils')

class RuntimeInfoConfig {
    isRuntimeInfoEnabled() {
        return true
    }
}

class DisableRuntimeInfoConfig {
    isRuntimeInfoEnabled() {
        return false
    }
}

class RuntimeInfoConfigBuilder {
    constructor(config) {
        this.config = config
    }

    build() {
        const runtimeInfo = valueOfBoolean('PINPOINT_RUNTIME_INFO') ?? this.config?.features?.runtimeInfo
        return runtimeInfo === false ? new DisableRuntimeInfoConfig() : new RuntimeInfoConfig()
    }
}

module.exports = { RuntimeInfoConfigBuilder }
