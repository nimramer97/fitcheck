/**
 * Canonical internal unit: centimetres (cm).
 * All display inputs/outputs convert to and from cm.
 */
window.FitCheckUnits = (() => {
  const CM_PER_UNIT = {
    cm: 1,
    m: 100,
    in: 2.54,
    ft: 30.48,
  };

  function toCm(value, unit) {
    const factor = CM_PER_UNIT[unit] || 1;
    return Number(value) * factor;
  }

  function fromCm(cm, unit) {
    const factor = CM_PER_UNIT[unit] || 1;
    return Number(cm) / factor;
  }

  function formatLength(cm, unit, decimals = 1) {
    const val = fromCm(cm, unit);
    const rounded = unit === 'cm' ? Math.round(val) : Number(val.toFixed(decimals));
    return `${rounded} ${unit}`;
  }

  function formatArea(areaCm2, unit) {
    const sqM = areaCm2 / 10000;
    if (unit === 'ft' || unit === 'in') {
      const sqFt = sqM * 10.7639104;
      return `${sqFt.toFixed(1)} sq ft`;
    }
    return `${sqM.toFixed(2)} m²`;
  }

  return {
    toCm,
    fromCm,
    formatLength,
    formatArea,
  };
})();
