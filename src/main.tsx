import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './lib/install'
import { watchPreferences } from './lib/motion'
import './styles/base.css'
import './styles/platform.css'
import './styles/games.css'

watchPreferences()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
