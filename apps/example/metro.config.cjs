const { getDefaultConfig } = require('expo/metro-config')
const path = require('path')

const projectRoot = __dirname
const monorepoRoot = path.resolve(projectRoot, '../..')

const config = getDefaultConfig(projectRoot)

config.watchFolders = [monorepoRoot]
config.resolver.nodeModulesPaths = [path.resolve(projectRoot, 'node_modules'), path.resolve(monorepoRoot, 'node_modules')]

const singletonRoot = path.join(projectRoot, 'package.json')
const previousResolve = config.resolver.resolveRequest
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const fromApp = moduleName === 'react' || moduleName === 'react-native' || moduleName.startsWith('react/') || moduleName.startsWith('react-native/')
  const nextContext = fromApp ? { ...context, originModulePath: singletonRoot } : context
  if (previousResolve) return previousResolve(nextContext, moduleName, platform)
  return context.resolveRequest(nextContext, moduleName, platform)
}

module.exports = config
