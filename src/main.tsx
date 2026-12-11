import { createRoot } from 'react-dom/client'
import App from './App'
import Showcase from './Showcase'
import './styles.css'

// #sprites shows every expression and animation frame, for reviewing the art.
const Root = location.hash === '#sprites' ? Showcase : App
createRoot(document.getElementById('root')!).render(<Root />)
