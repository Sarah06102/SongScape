import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Home from './pages/Home'
import Dashboard from './pages/Dashboard'
import Artist from './pages/Artist'
import Match from './pages/Match'

function App() {
  return (
    <>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/artist/:id" element={<Artist />} />
          <Route path="/match/:code" element={<Match />} />
        </Routes>
      </BrowserRouter>
    </>
  )
}

export default App
