/**
 * Pinpoint Node.js Agent
 * Copyright 2020-present NAVER Corp.
 * Apache License v2.0
 */

'use strict'

// null, or an object without toString such as querystring.parse('a=1'), keeps its place as ''
function bindValue(value) {
    if (value == null || !isConvertible(value)) {
        return ''
    }
    return String(value)
}

function isConvertible(value) {
    return typeof value[Symbol.toPrimitive] === 'function' ||
        typeof value.toString === 'function' ||
        typeof value.valueOf === 'function'
}

module.exports = bindValue
