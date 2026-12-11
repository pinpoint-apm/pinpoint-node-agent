/**
 * Pinpoint Node.js Agent
 * Copyright 2020-present NAVER Corp.
 * Apache License v2.0
 */

'use strict'

const statMessages = require('../data/v1/Stat_pb')
const { readAppDependencies } = require('./app-dependencies')

// Sent as PAgentInfo.serverMetaData, like DefaultServerMetaData.java
class AppInfo {
  constructor(serverInfo, vmArgs, dependencies) {
    this.serverInfo = serverInfo
    this.vmArgs = vmArgs
    this.dependencies = dependencies
  }

  toProtocolBuffer() {
    const pServerMetaData = new statMessages.PServerMetaData()
    pServerMetaData.setServerinfo(this.serverInfo)
    pServerMetaData.setVmargList(this.vmArgs)
    // Java lists the libraries of a deployed app as a PServiceInfo, e.g. "Spring Boot (JarLauncher)"
    const pServiceInfo = new statMessages.PServiceInfo()
    pServiceInfo.setServicename(`Node.js (${process.platform}, ${process.arch})`)
    pServiceInfo.setServicelibList(this.dependencies)
    pServerMetaData.setServiceinfoList([pServiceInfo])
    return pServerMetaData
  }
}

class AppInfoBuilder {
  constructor(appInfoConfig) {
    this.appInfoConfig = appInfoConfig
  }

  // The app may change process.env.NODE_OPTIONS while the dependencies are read, so the options are read first
  async build() {
    const serverInfo = `Node.js ${process.version}`
    const vmArgs = nodeOptions()
    const dependencies = await readAppDependencies(this.appInfoConfig.getRoot())
    return new AppInfo(serverInfo, vmArgs, dependencies)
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
  AppInfo,
  AppInfoBuilder
}
