/**
 * Pinpoint Node.js Agent
 * Copyright 2020-present NAVER Corp.
 * Apache License v2.0
 */

'use strict'

const logger = require('./utils/log/logger')
const { AgentInfoBuilder } = require('./agent-info/agent-info')
const { AppInfoBuilder } = require('./agent-info/app-info')
const { AppInfoConfigBuilder } = require('./agent-info/app-info-config-builder')
const DataSender = require('./client/data-sender')
const GrpcDataSender = require('./client/grpc-data-sender')
const { ClientHeader, makeClientHeaderInterceptor } = require('./name/client-header')
const stringMetaService = require('./context/string-meta-service')
const apiMetaService = require('./context/api-meta-service')
const TraceContextBuilder = require('./context/trace-context-builder')
const { ModuleHook } = require('./instrumentation/module-hook')
const Scheduler = require('./utils/scheduler')
const AgentStatsMonitor = require('./metric/agent-stats-monitor')
const PingScheduler = require('./metric/ping-scheduler')

class Agent {
    constructor(dataSender, config, logger, traceContext, agentStartTime) {
        this.dataSender = dataSender
        this.config = config
        this.logger = logger
        this.traceContext = traceContext
        this.agentStartTime = agentStartTime
    }

    start() {
        this.logger.warn('[Pinpoint Agent] Configuration', this.config)

        this.agentInfo = new AgentInfoBuilder(this.config, this.agentStartTime).build()
        this.dataSender.send(this.agentInfo)
        stringMetaService.init(this.dataSender)
        apiMetaService.init(this.dataSender)

        this.moduleHook = new ModuleHook(this)
        this.moduleHook.start()

        this.shutdownServices = this.services
            .map(service => service.call(this, this.dataSender))
            .filter(service => service && typeof service.shutdown === 'function')

        this.logger.warn('[Pinpoint Agent][' + this.config.getAgentId() + '] Initialized', this.agentInfo)
    }

    createTraceObject() {
        return this.traceContext.newTraceObject()
    }

    currentTraceObject() {
        return this.traceContext.currentTraceObject()
    }

    completeTraceObject(trace) {
        this.traceContext.completeTraceObject(trace)
    }

    getConfig() {
        return this.config
    }

    getTraceContext() {
        return this.traceContext
    }

    shutdown() {
        this.moduleHook?.stop()
        this.shutdownServices?.forEach(service => service.shutdown())
        this.dataSender.close()
    }
}

class DisabledAgent {
    constructor(config, logger) {
        this.config = config
        this.logger = logger
    }

    start() {
        this.logger.warn('[Pinpoint Agent] Configuration', this.config)
        this.logger.warn('[Pinpoint Agent][' + this.config.getAgentId() + '] Disabled')
    }

    createTraceObject() {}

    currentTraceObject() {}

    completeTraceObject() {}

    getConfig() {
        return this.config
    }

    getTraceContext() {}

    shutdown() {}
}

class AgentBuilder {
    constructor(config) {
        this.config = config
        this.services = []
        this.enablePingScheduler = true
        this.enableServiceCommand = true
        this.enrichers = []
    }

    setDataSender(dataSender) {
        this.dataSender = dataSender
        return this
    }

    setLogger(logger) {
        this.logger = logger
        return this
    }

    addService(service) {
        this.services.push(service)
        return this
    }

    disablePingScheduler() {
        this.enablePingScheduler = false
        return this
    }

    disableServiceCommand() {
        this.enableServiceCommand = false
        return this
    }

    addEnricher(enricher) {
        this.enrichers.push(enricher)
        return this
    }

    setSpanRecorderFactory(spanRecorderFactory) {
        this.spanRecorderFactory = spanRecorderFactory
        return this
    }

    setParsingResultFactory(parsingResultFactory) {
        this.parsingResultFactory = parsingResultFactory
        return this
    }

    build() {
        if (this.config.enable === false) {
            return new DisabledAgent(this.config, this.logger ?? logger.getLogger())
        }

        const agentStartTime = String(Date.now() - Math.floor(process.uptime() * 1000))
        if (!this.dataSender) {
            this.dataSender = new DataSender(this.config, new GrpcDataSender(this.config, [makeClientHeaderInterceptor(ClientHeader.make(agentStartTime, this.config))]))
        }
        const traceContextBuilder = new TraceContextBuilder(this.config)
            .setDataSender(this.dataSender)
            .setSpanRecorderFactory(this.spanRecorderFactory)
            .setParsingResultFactory(this.parsingResultFactory)
        this.enrichers.forEach(enricher => traceContextBuilder.addEnricher(enricher))
        const traceContext = traceContextBuilder.build(agentStartTime)
        const agent = new Agent(this.dataSender, this.config, this.logger ?? logger.getLogger(), traceContext, agentStartTime)

        const appInfoConfig = new AppInfoConfigBuilder(this.config).build()
        if (appInfoConfig.isEnabled()) {
            this.addService(async function (dataSender) {
                dataSender.send(this.agentInfo.cloneWithAppInfo(await new AppInfoBuilder(appInfoConfig).build()))
            })
        }

        if (this.config.isStatsMonitoringEnabled()) {
            this.addService((dataSender) => {
                const agentStatsMonitor = new AgentStatsMonitor(dataSender, this.config.getAgentId(), agentStartTime, { gcStats: this.config.isGcStatsEnabled(), fileDescriptorStats: this.config.isFileDescriptorStatsEnabled() })
                const scheduler = new Scheduler(agentStatsMonitor.getCollectInterval())
                scheduler.addJob(() => { agentStatsMonitor.run() })
                scheduler.start()
                return {
                    shutdown() {
                        scheduler.stop()
                        agentStatsMonitor.shutdown()
                    }
                }
            })
        }

        if (this.enablePingScheduler) {
            this.addService((dataSender) => {
                const pingScheduler = new PingScheduler(dataSender)
                return {
                    shutdown() {
                        pingScheduler.stop()
                    }
                }
            })
        }

        if (this.enableServiceCommand) {
            this.addService((dataSender) => {
                dataSender.sendSupportedServicesCommand()
            })
        }

        agent.services = this.services
        return agent
    }
}

module.exports = { Agent, AgentBuilder }