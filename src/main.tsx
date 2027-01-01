import { render } from 'preact'
import { App } from './app'
import { retryUnsaved } from './storage/unfinished'
import { watchForUpdates } from './updates'
import './styles.css'

render(<App />, document.getElementById('app')!)
void retryUnsaved()
if (import.meta.env.PROD) watchForUpdates()
