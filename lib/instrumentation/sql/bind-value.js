/**
 * Pinpoint Node.js Agent
 * Copyright 2020-present NAVER Corp.
 * Apache License v2.0
 */

'use strict'

// ref: pinpoint.config profiler.jdbc.format.maxwidth, profiler.jdbc.maxsqlbindvaluesize
const maxWidth = 64
const maxSqlBindValueSize = 1024

function bindValue(value) {
    if (Array.isArray(value)) {
        return bindValueToString(value.flat(Infinity))
    }
    // null, or an object without toString such as querystring.parse('a=1'), keeps its place as ''
    if (value == null || !isConvertible(value)) {
        return ''
    }
    return abbreviate(String(value))
}

// ref: BindValueUtils.java bindValueToString
function bindValueToString(values) {
    let result = ''
    for (let index = 0; index < values.length; index++) {
        if (index > 0) {
            result += ', '
        }
        if (result.length >= maxSqlBindValueSize) {
            return `${result}...(${values.length})`
        }
        result += bindValue(values[index])
    }
    return result
}

function isConvertible(value) {
    return typeof value[Symbol.toPrimitive] === 'function' ||
        typeof value.toString === 'function' ||
        typeof value.valueOf === 'function'
}

// ref: StringUtils.java abbreviate
function abbreviate(string) {
    if (string.length <= maxWidth) {
        return string
    }
    return `${string.slice(0, maxWidth)}...(${string.length})`
}

module.exports = bindValue
