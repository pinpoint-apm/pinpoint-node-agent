/**
 * Pinpoint Node.js Agent
 * Copyright 2020-present NAVER Corp.
 * Apache License v2.0
 */

'use strict'

const statMessages = require('../data/v1/Stat_pb')

// DefaultServerMetaData.java
class AppProcessRuntimeInfo {
  constructor(serverInfo, vmArgs) {
    this.serverInfo = serverInfo
    this.vmArgs = vmArgs
  }

  toProtocolBuffer() {
    const pServerMetaData = new statMessages.PServerMetaData()
    pServerMetaData.setServerinfo(this.serverInfo)
    pServerMetaData.setVmargList(this.vmArgs)
    return pServerMetaData
  }
}

class AppProcessRuntimeInfoBuilder {
  build() {
    return new AppProcessRuntimeInfo(`Node.js ${process.version}`, nodeOptions())
  }
}

// NODE_OPTIONS="--enable-source-maps" node --max-old-space-size=4096 server.js
// process.execArgv: ["--max-old-space-size=4096"]
// vmArgs: ["--max-old-space-size=4096", "NODE_OPTIONS=--enable-source-maps"]
function nodeOptions() {
  const vmArgs = [...process.execArgv]
  if (process.env.NODE_OPTIONS) {
    vmArgs.push(`NODE_OPTIONS=${process.env.NODE_OPTIONS}`)
  }
  return vmArgs
}

module.exports = {
  AppProcessRuntimeInfo,
  AppProcessRuntimeInfoBuilder
}
