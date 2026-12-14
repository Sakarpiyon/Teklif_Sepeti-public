import { useEffect, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { TrainingBar } from '../components/TrainingBar'
import { useTrainingStore } from '../hooks/useTrainingStore'
import { cancelTrainingFlow, confirmTrainingInjection, finishTrainingFlow } from './trainingController'

let root: Root | null = null
let container: HTMLDivElement | null = null

export function showTrainingBar() {
  if (container) return
  container = document.createElement('div')
  container.id = 'b2b-training-bar'
  document.body.appendChild(container)
  root = createRoot(container)
  root.render(
    <TrainingBarWrapper />
  )
}

export function hideTrainingBar() {
  root?.unmount()
  root = null
  container?.remove()
  container = null
}

function TrainingBarWrapper() {
  const context = useTrainingStore((state) => state.context)
  const step = useTrainingStore((state) => state.step)
  const selectors = useTrainingStore((state) => state.selectors)
  const [showToast, setShowToast] = useState(false)

  useEffect(() => {
    if (step !== 'completed') return
    setShowToast(true)
    const timeout = window.setTimeout(() => {
      setShowToast(false)
      finishTrainingFlow()
      hideTrainingBar()
      window.location.reload()
    }, 2000)

    return () => window.clearTimeout(timeout)
  }, [step])

  if (!context) return null

  return (
    <TrainingBar
      context={context}
      step={step}
      selectors={selectors}
      showToast={showToast}
      onConfirm={confirmTrainingInjection}
      onCancel={() => {
        cancelTrainingFlow()
        hideTrainingBar()
      }}
      onFinish={() => {
        finishTrainingFlow()
        hideTrainingBar()
      }}
    />
  )
}
