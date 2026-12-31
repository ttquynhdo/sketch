import { render } from 'preact'
import { App } from './app'
import { retryUnsaved } from './storage/unfinished'
import './styles.css'

render(<App />, document.getElementById('app')!)
void retryUnsaved()
