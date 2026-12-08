import '#/platform/markBundleStartTime'
import '#/platform/polyfills'

import {registerRootComponent} from 'expo'

import {initEleanorRecorder} from '#/analytics/eleanorRecorder'
import App from '#/App'

initEleanorRecorder()
registerRootComponent(App)
