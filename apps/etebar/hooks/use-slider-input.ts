// Source: vendor/metronic/metronic-tailwind-react-demos/hooks/use-slider-input.ts
import { useCallback, useState } from 'react'

interface UseSliderInputProps {
  minValue: number
  maxValue: number
  initialValue: [number, number]
}

export function useSliderInput({ minValue, maxValue, initialValue }: UseSliderInputProps) {
  const [sliderValues, setSliderValues] = useState<[number, number]>(initialValue)
  const [inputValues, setInputValues] = useState<[number, number]>(initialValue)

  const handleSliderChange = useCallback((values: [number, number]) => {
    setSliderValues(values)
    setInputValues(values)
  }, [])

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>, index: 0 | 1) => {
      const newValue = parseFloat(e.target.value)
      if (!isNaN(newValue)) {
        const updated = [...inputValues] as [number, number]
        updated[index] = newValue
        setInputValues(updated)
      }
    },
    [inputValues],
  )

  const validateAndUpdateValue = useCallback(
    (value: number, index: 0 | 1) => {
      const updated = [...sliderValues] as [number, number]
      if (index === 0) {
        updated[0] = Math.max(minValue, Math.min(value, sliderValues[1]))
      } else {
        updated[1] = Math.min(maxValue, Math.max(value, sliderValues[0]))
      }
      setSliderValues(updated)
      setInputValues(updated)
    },
    [sliderValues, minValue, maxValue],
  )

  return {
    sliderValues,
    inputValues,
    setSliderValues,
    setInputValues,
    handleSliderChange,
    handleInputChange,
    validateAndUpdateValue,
  }
}
