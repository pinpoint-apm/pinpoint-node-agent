/**
 * Pinpoint Node.js Agent
 * Copyright 2020-present NAVER Corp.
 * Apache License v2.0
 */

'use strict'

const path = require('path')
const fs = require('fs')
const { createRequire } = require('module')
const log = require('../utils/log/logger')

const MAX_INSTALLED_PACKAGES = 300

// The installed packages reached from the app package.json through dependencies and optionalDependencies,
// as the sorted name@version list. devDependencies and peerDependencies are not followed.
async function readAppDependencies(appRoot) {
  try {
    const startTime = performance.now()
    const root = await fs.promises.realpath(appRoot)
    const names = dependencyNames(await parsePackageJson(root))
    const dependencies = [...await findInstalledPackages(root, names)].sort()
    log.warn(`Reading ${dependencies.length} app dependencies took ${Math.round(performance.now() - startTime)}ms`)
    return dependencies
  } catch (error) {
    log.warn(`Failed to read the app dependencies in ${appRoot}`, error)
    return []
  }
}

async function parsePackageJson(dir) {
  return JSON.parse(await fs.promises.readFile(path.join(dir, 'package.json'), 'utf8'))
}

function dependencyNames(packageJson) {
  return Object.keys({ ...packageJson.dependencies, ...packageJson.optionalDependencies })
}

// Breadth first, so the MAX_INSTALLED_PACKAGES packages closest to the app package.json are found first
async function findInstalledPackages(root, names) {
  const visitedDirs = new Set()
  const installedPackages = new Set()
  const dependents = [{ dir: root, names }]
  for (const dependent of dependents) {
    for (const name of dependent.names) {
      const dir = await resolvePackageDir(root, dependent.dir, name)
      if (!dir || visitedDirs.has(dir)) {
        continue
      }

      const packageJson = await readPackageJson(dir)
      if (typeof packageJson?.name !== 'string' || typeof packageJson.version !== 'string') {
        continue
      }
      visitedDirs.add(dir)
      installedPackages.add(`${packageJson.name}@${packageJson.version}`)
      if (installedPackages.size === MAX_INSTALLED_PACKAGES) {
        return installedPackages
      }
      dependents.push({ dir, names: dependencyNames(packageJson) })
    }
  }
  return installedPackages
}

// Node's lookup paths for the package, limited to the node_modules in the app root.
// The trailing slash gets the node_modules lookup paths also for a name of a Node.js built-in module,
// which a package loads from node_modules with require('punycode/')
async function resolvePackageDir(root, dependentDir, name) {
  const lookupPaths = createRequire(path.join(dependentDir, 'package.json')).resolve.paths(`${name}/`)
  for (const nodeModules of lookupPaths.filter(dir => path.basename(dir) === 'node_modules' && isInside(root, dir))) {
    try {
      const packageDir = await fs.promises.realpath(path.join(nodeModules, name))
      // A package uses the version in the nearest node_modules, so the lookup ends at the first one found,
      // and one linked outside the app root is left out rather than a version further up that is not used
      return isInside(root, packageDir) ? packageDir : undefined
    } catch {
      // not installed in this node_modules
    }
  }
}

// path.relative(from, to) returns the relative path from `from` to `to`. With the app root as `from`,
// dir is not inside the app root when relative is one of these (app root /app):
// | condition                             | dir                              | relative   |
// | relative !== ''                       | /app (the app root itself)       | ''         |
// | relative !== '..'                     | / (the parent)                   | ..         |
// | !relative.startsWith('..' + path.sep) | /other/x (outside)               | ../other/x |
// | !path.isAbsolute(relative)            | D:\lib (another drive, Windows)  | D:\lib     |
function isInside(root, dir) {
  const relative = path.relative(root, dir)
  return relative !== '' && relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative)
}

async function readPackageJson(dir) {
  try {
    return await parsePackageJson(dir)
  } catch (error) {
    log.debug(`Failed to read package.json in ${dir}`, error)
  }
}

module.exports = { readAppDependencies }
