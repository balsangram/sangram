import { useCallback, useState } from 'react'
import BubbleBackground from './components/BubbleBackground/BubbleBackground'
import Cursor from './components/Cursor/Cursor'
import FloatingActions from './components/FloatingActions/FloatingActions'
import Footer from './components/Footer/Footer'
import FullScreenLoader from './components/FullScreenLoader/FullScreenLoader'
import Home from './pages/Home'
import Navbar from './components/Navbar/Navbar'
import TypographyControls from './components/TypographyControls/TypographyControls'
import useTimeTheme from './hooks/useTimeTheme'
import useWeather from './hooks/useWeather'

import './styles/global.css'

export default function App() {
  const [ready, setReady] = useState(false)
  const handleDone = useCallback(() => setReady(true), [])
  const weatherState = useWeather()
  const timeState = useTimeTheme(weatherState.weather.timeZone)

  return (
    <>
      {!ready ? <FullScreenLoader onDone={handleDone} /> : null}
      <BubbleBackground effect={weatherState.weather.effect} theme={timeState.theme} />
      <Cursor />
      <Navbar />
      <TypographyControls timeState={timeState} weatherState={weatherState} />
      <FloatingActions />
      <main>
        <Home ready={ready} />
      </main>
      <Footer weatherEffect={weatherState.weather.effect} />
    </>
  )
}
