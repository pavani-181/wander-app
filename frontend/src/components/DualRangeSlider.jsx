import { useState, useEffect } from "react";

export default function DualRangeSlider({ min, max, step, value, onChange }) {
  const [minVal, setMinVal] = useState(value?.min ?? min);
  const [maxVal, setMaxVal] = useState(value?.max ?? max);

  useEffect(() => {
    setMinVal(value?.min ?? min);
    setMaxVal(value?.max ?? max);
  }, [value, min, max]);

  const handleMinChange = (e) => {
    const newVal = Math.min(Number(e.target.value), maxVal - step);
    setMinVal(newVal);
    onChange({ min: newVal, max: maxVal });
  };

  const handleMaxChange = (e) => {
    const newVal = Math.max(Number(e.target.value), minVal + step);
    setMaxVal(newVal);
    onChange({ min: minVal, max: newVal });
  };

  const getPercent = (value) => Math.round(((value - min) / (max - min)) * 100);

  return (
    <div className="dual-slider-container">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={minVal}
        onChange={handleMinChange}
        className="dual-slider-input"
        style={{ zIndex: minVal > max - 100 ? 5 : 3 }}
      />
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={maxVal}
        onChange={handleMaxChange}
        className="dual-slider-input"
        style={{ zIndex: 4 }}
      />
      <div className="dual-slider-track" />
      <div
        className="dual-slider-range"
        style={{
          left: `${getPercent(minVal)}%`,
          width: `${getPercent(maxVal) - getPercent(minVal)}%`,
        }}
      />
    </div>
  );
}
