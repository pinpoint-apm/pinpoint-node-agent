/**
 * Pinpoint Node.js Agent
 * Copyright 2020-present NAVER Corp.
 * Apache License v2.0
 */

'use strict'

const os = require('os')
const internalIp = require('internal-ip')
const agentPackage = require('../../../package')
const ServiceType = require('../../context/service-type')
const statMessages = require('../v1/Stat_pb')

class AgentInfo {
  constructor(agentId, agentName, applicationName, serviceType, container, agentStartTime, agentVersion, hostname, ip, pid, vmVersion, appProcessRuntimeInfo) {
    this.agentId = agentId
    this.agentName = agentName
    this.applicationName = applicationName
    this.serviceType = serviceType
    this.container = container
    this.agentStartTime = agentStartTime
    this.agentVersion = agentVersion
    this.hostname = hostname
    this.ip = ip
    this.pid = pid
    this.vmVersion = vmVersion
    this.appProcessRuntimeInfo = appProcessRuntimeInfo
  }

  isAgentInfo() {
    return true
  }

  getAgentId() {
    return this.agentId
  }

  getAgentName() {
    return this.agentName
  }

  getApplicationName() {
    return this.applicationName
  }

  getApplicationServiceType() {
    return this.serviceType
  }

  getAgentStartTime() {
    return this.agentStartTime
  }

  cloneWithAppProcessRuntimeInfo(appProcessRuntimeInfo) {
    return new AgentInfo(this.agentId, this.agentName, this.applicationName, this.serviceType, this.container, this.agentStartTime, this.agentVersion, this.hostname, this.ip, this.pid, this.vmVersion, appProcessRuntimeInfo)
  }

  toProtocolBuffer() {
    const pAgentInfo = new statMessages.PAgentInfo()
    pAgentInfo.setHostname(this.hostname)
    pAgentInfo.setIp(this.ip)
    pAgentInfo.setPorts('')
    pAgentInfo.setServicetype(this.serviceType)
    pAgentInfo.setPid(this.pid)
    pAgentInfo.setAgentversion(this.agentVersion)
    pAgentInfo.setVmversion(this.vmVersion)
    pAgentInfo.setContainer(this.container)
    if (this.appProcessRuntimeInfo) {
      pAgentInfo.setServermetadata(this.appProcessRuntimeInfo.toProtocolBuffer())
    }
    return pAgentInfo
  }
}

class AgentInfoBuilder {
  constructor(config, agentStartTime) {
    this.config = config
    this.agentStartTime = agentStartTime
  }

  build() {
    return new AgentInfo(
      this.config.getAgentId(),
      this.config.getAgentName(),
      this.config.getApplicationName(),
      ServiceType.node.getCode(),
      this.config.isContainerEnvironment(),
      this.agentStartTime,
      agentPackage.version,
      os.hostname(),
      internalIp.v4.sync(),
      process.pid,
      process.versions.node
    )
  }
}

module.exports = {
  AgentInfo,
  AgentInfoBuilder
}
