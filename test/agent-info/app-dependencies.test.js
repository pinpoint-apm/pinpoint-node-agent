/**
 * Pinpoint Node.js Agent
 * Copyright 2020-present NAVER Corp.
 * Apache License v2.0
 */

const test = require('tape')
const fs = require('fs')
const os = require('os')
const path = require('path')
const loglevel = require('loglevel')
const { readAppDependencies } = require('../../lib/agent-info/app-dependencies')

test('readAppDependencies lists the installed packages reached through dependencies and optionalDependencies', async (t) => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'app-dependencies-'))
    t.teardown(() => fs.rmSync(workspace, { recursive: true, force: true }))

    writePackageJson(path.join(workspace, 'node_modules/outside'), { name: 'outside', version: '1.0.0' })
    writePackageJson(path.join(workspace, 'node_modules/linked'), { name: 'linked', version: '9.9.9' })
    const appRoot = path.join(workspace, 'app')
    writePackageJson(appRoot, {
        name: 'app',
        version: '1.0.0',
        dependencies: { app: 'file:.', events: '^3.0.0', express: '^5.0.0', '@grpc/grpc-js': '^1.0.0', pnpmlike: '^1.0.0', outside: '^1.0.0' },
        optionalDependencies: { sharp: '^0.34.0', 'swc-win32': '^1.0.0' },
        devDependencies: { tape: '^5.0.0' },
        peerDependencies: { react: '^19.0.0' }
    })
    const nodeModules = path.join(appRoot, 'node_modules')
    writePackageJson(path.join(nodeModules, 'express'), { name: 'express', version: '5.1.0', dependencies: { debug: '^4.0.0', linked: '^1.0.0', misplaced: '^1.0.0' } })
    writePackageJson(path.join(nodeModules, 'express/node_modules/debug'), { name: 'debug', version: '4.4.0' })
    fs.symlinkSync(path.join(workspace, 'node_modules/linked'), path.join(nodeModules, 'express/node_modules/linked'), 'dir')
    writePackageJson(path.join(nodeModules, 'linked'), { name: 'linked', version: '1.0.0' })
    writePackageJson(path.join(nodeModules, 'node_modules/misplaced'), { name: 'misplaced', version: '1.0.0' })
    writePackageJson(path.join(nodeModules, '@grpc/grpc-js'), { name: '@grpc/grpc-js', version: '1.14.0', dependencies: { debug: '^2.0.0' } })
    writePackageJson(path.join(nodeModules, 'debug'), { name: 'debug', version: '2.6.9' })
    writePackageJson(path.join(nodeModules, 'sharp'), { name: 'sharp', version: '0.34.1' })
    writePackageJson(path.join(nodeModules, 'events'), { name: 'events', version: '3.3.0' })
    writePackageJson(path.join(nodeModules, 'tape'), { name: 'tape', version: '5.9.0' })
    writePackageJson(path.join(nodeModules, 'react'), { name: 'react', version: '19.0.0' })
    const pnpmStore = path.join(nodeModules, '.pnpm')
    writePackageJson(path.join(pnpmStore, 'pnpmlike@1.0.0/node_modules/pnpmlike'), { name: 'pnpmlike', version: '1.0.0', dependencies: { ms: '^2.0.0' } })
    writePackageJson(path.join(pnpmStore, 'ms@2.1.3/node_modules/ms'), { name: 'ms', version: '2.1.3' })
    fs.symlinkSync(path.join(pnpmStore, 'ms@2.1.3/node_modules/ms'), path.join(pnpmStore, 'pnpmlike@1.0.0/node_modules/ms'), 'dir')
    fs.symlinkSync(path.join(pnpmStore, 'pnpmlike@1.0.0/node_modules/pnpmlike'), path.join(nodeModules, 'pnpmlike'), 'dir')
    fs.symlinkSync(appRoot, path.join(nodeModules, 'app'), 'dir')

    const dependencies = await readAppDependencies(appRoot)

    t.deepEqual(dependencies, [
        '@grpc/grpc-js@1.14.0',
        'debug@2.6.9',
        'debug@4.4.0',
        'events@3.3.0',
        'express@5.1.0',
        'ms@2.1.3',
        'pnpmlike@1.0.0',
        'sharp@0.34.1'
    ], 'the installed dependencies are listed as sorted name@version')
    t.true(dependencies.includes('debug@4.4.0') && dependencies.includes('debug@2.6.9'), 'a nested node_modules package and a hoisted package with the same name are both listed')
    t.true(dependencies.includes('ms@2.1.3'), 'a dependency linked next to a pnpm store package is listed')
    t.true(dependencies.includes('sharp@0.34.1'), 'an installed optionalDependency is listed')
    t.false(dependencies.some(dependency => dependency.startsWith('swc-win32@')), 'an optionalDependency that is not installed is not listed')
    t.false(dependencies.some(dependency => dependency.startsWith('tape@')), 'an installed devDependency is not listed')
    t.false(dependencies.some(dependency => dependency.startsWith('react@')), 'an installed peerDependency is not listed')
    t.false(dependencies.some(dependency => dependency.startsWith('outside@')), 'a package installed outside the app root is not read')
    t.false(dependencies.some(dependency => dependency.startsWith('app@')), 'the app linked into its own node_modules is not listed')
    t.false(dependencies.some(dependency => dependency.startsWith('linked@')), 'a dependency linked outside the app root is not listed, and the one further up that require() does not load is not listed either')
    t.false(dependencies.some(dependency => dependency.startsWith('misplaced@')), 'a package in node_modules/node_modules, where require() does not look, is not listed')
    t.true(dependencies.includes('events@3.3.0'), 'a package named like a Node.js built-in module, which a package loads with require(\'events/\'), is listed')

    t.teardown(serveAsFileSystemRoot(appRoot))
    const dependenciesAtFileSystemRoot = await readAppDependencies('/')
    t.deepEqual(dependenciesAtFileSystemRoot, dependencies, 'an app at the file system root, like a Docker image without WORKDIR, lists the same packages')
    t.end()
})

test('readAppDependencies logs a warning and lists no package when the app package.json cannot be read', async (t) => {
    const warnings = []
    const originalWarn = loglevel.warn
    loglevel.warn = function () { warnings.push(Array.from(arguments).join(' ')) }
    const appRootWithoutPackageJson = fs.mkdtempSync(path.join(os.tmpdir(), 'app-dependencies-'))
    t.teardown(() => {
        loglevel.warn = originalWarn
        fs.rmSync(appRootWithoutPackageJson, { recursive: true, force: true })
    })

    t.deepEqual(await readAppDependencies('/no/such/dir'), [], 'an app root that does not exist lists no package')
    t.deepEqual(await readAppDependencies(appRootWithoutPackageJson), [], 'an app root without package.json lists no package')

    t.equal(warnings.length, 2, 'one warning for each app root')
    t.true(warnings[0].startsWith('Failed to read the app dependencies: cannot read /no/such/dir/package.json'), 'the warning names the package.json of the app root that does not exist')
    t.true(warnings[1].startsWith(`Failed to read the app dependencies: cannot read ${path.join(appRootWithoutPackageJson, 'package.json')}`), 'the warning names the missing package.json')
    t.end()
})

function writePackageJson(dir, packageJson) {
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify(packageJson))
}

// Serves the files under dir as the paths under /, because a test cannot write /package.json.
// A link outside dir keeps its real path, which is not served.
function serveAsFileSystemRoot(dir) {
    const root = fs.realpathSync(dir)
    const { realpath, readFile } = fs.promises
    fs.promises.realpath = async (file) => {
        const target = await realpath(path.join(root, file))
        const relative = path.relative(root, target)
        return relative.startsWith('..') ? target : path.join('/', relative)
    }
    fs.promises.readFile = (file, options) => readFile(path.join(root, file), options)
    return () => Object.assign(fs.promises, { realpath, readFile })
}
