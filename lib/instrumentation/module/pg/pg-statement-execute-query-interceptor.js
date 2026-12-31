/**
 * Pinpoint Node.js Agent
 * Copyright 2020-present NAVER Corp.
 * Apache License v2.0
 */

'use strict'

const serviceType = require('./pg-execute-query-service-type')
const MethodDescriptorBuilder = require('../../../context/method-descriptor-builder')
const PostgreSQLRecorder = require('./pg-recorder')
const apiMetaService = require('../../../context/api-meta-service')
const bindValue = require('../../sql/bind-value')

class PostgreSQLStatementExecuteQueryInterceptor {
    constructor(className) {
        this.methodDescriptorBuilder = new MethodDescriptorBuilder('query')
        this.methodDescriptorBuilder.setClassName(className)
    }

    doInBeforeTrace(recorder, target, args) {
        if (typeof target?.connectionParameters == 'object') {
            PostgreSQLRecorder.recordDatabaseInfo(recorder, target.connectionParameters)
        }
        recorder.recordSqlInfo(this.sql(args), this.bindString(args))
    }

    // client.query('SELECT ...', ['a'])
    // client.query({ text: 'SELECT ...', values: ['a'] })
    sql(args) {
        return args[0]?.text ?? args[0]
    }

    // pg runs the values argument, not the values of the query config
    bindString(args) {
        const values = Array.isArray(args[1]) ? args[1] : args[0]?.values
        if (Array.isArray(values)) {
            return values.map(value => bindValue(value)).join(', ')
        }
    }

    doInAfterTrace(recorder) {
        recorder.recordApi(apiMetaService.cacheApiWithBuilder(this.methodDescriptorBuilder))
        recorder.recordServiceType(serviceType)
    }

    callbackIndexOf(args) {
        let functionIndex = -1
        for (let index = 0; index < args.length; index++) {
            if (typeof args[index] === 'function') {
                functionIndex = index
            }

        }
        if (functionIndex < 0) {
            return
        }

        return functionIndex
    }
}

module.exports = PostgreSQLStatementExecuteQueryInterceptor