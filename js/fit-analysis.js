/**
 * FitCheck Fit Analysis Engine
 * Operates strictly in centimetres (cm) using axis-aligned bounding boxes for 90-degree rotations.
 */
window.FitCheckAnalysis = (() => {
  /**
   * Returns effective width (X-axis) and height (Y-axis) in cm after 90-deg rotation.
   */
  function getEffectiveBox(item) {
    const rot = ((item.rotation || 0) % 360 + 360) % 360;
    const swapped = rot === 90 || rot === 270;
    const w = swapped ? item.widthCm : item.lengthCm;
    const h = swapped ? item.lengthCm : item.widthCm;
    return {
      x: item.xCm,
      y: item.yCm,
      w,
      h,
      right: item.xCm + w,
      bottom: item.yCm + h,
    };
  }

  function boxesOverlap(a, b) {
    const eps = 0.01;
    return (
      a.x < b.right - eps &&
      a.right > b.x + eps &&
      a.y < b.bottom - eps &&
      a.bottom > b.y + eps
    );
  }

  function edgeDistance(a, b) {
    const dx = Math.max(0, a.x - b.right, b.x - a.right);
    const dy = Math.max(0, a.y - b.bottom, b.y - a.bottom);
    return Math.hypot(dx, dy);
  }

  /**
   * Analyze all placed items inside a room.
   * @param {Object} room - { lengthCm, widthCm }
   * @param {Array} items - placed furniture items
   * @param {number} clearanceCm - configurable clearance guideline (0 disables)
   */
  function analyzeRoom(room, items, clearanceCm = 60) {
    const boxes = items.map((item) => ({
      item,
      box: getEffectiveBox(item),
    }));

    const itemResults = new Map();
    let outOfBoundsCount = 0;
    let overlapCount = 0;
    let clearanceCount = 0;

    for (const entry of boxes) {
      const { item, box } = entry;
      const issues = [];
      const outOfBounds =
        box.x < -0.01 ||
        box.y < -0.01 ||
        box.right > room.lengthCm + 0.01 ||
        box.bottom > room.widthCm + 0.01;

      if (outOfBounds) {
        issues.push('Outside room walls');
        outOfBoundsCount++;
      }

      const overlappingNames = [];
      const clearanceNames = [];

      for (const other of boxes) {
        if (other.item.instanceId === item.instanceId) continue;

        if (boxesOverlap(box, other.box)) {
          overlappingNames.push(other.item.name);
        } else if (clearanceCm > 0) {
          const dist = edgeDistance(box, other.box);
          if (dist < clearanceCm - 0.01) {
            clearanceNames.push(`${other.item.name} (${Math.round(dist)} cm)`);
          }
        }
      }

      if (overlappingNames.length > 0) {
        issues.push(`Overlaps: ${overlappingNames.join(', ')}`);
        overlapCount++;
      }
      if (clearanceNames.length > 0) {
        issues.push(`Tight clearance (< ${clearanceCm} cm): ${clearanceNames.join(', ')}`);
        clearanceCount++;
      }

      let status = 'fits';
      if (outOfBounds) status = 'out_of_bounds';
      else if (overlappingNames.length > 0) status = 'overlap';
      else if (clearanceNames.length > 0) status = 'clearance';

      itemResults.set(item.instanceId, {
        status,
        issues,
        box,
      });
    }

    const roomAreaCm2 = room.lengthCm * room.widthCm;
    const occupiedAreaCm2 = items.reduce(
      (sum, item) => sum + item.lengthCm * item.widthCm,
      0
    );
    const freeAreaCm2 = Math.max(0, roomAreaCm2 - occupiedAreaCm2);
    const occupiedPct = roomAreaCm2 > 0 ? Math.min(100, (occupiedAreaCm2 / roomAreaCm2) * 100) : 0;

    return {
      itemResults,
      roomAreaCm2,
      occupiedAreaCm2,
      freeAreaCm2,
      occupiedPct,
      outOfBoundsCount,
      overlapCount,
      clearanceCount,
      allFit: outOfBoundsCount === 0 && overlapCount === 0 && clearanceCount === 0,
    };
  }

  return {
    getEffectiveBox,
    analyzeRoom,
  };
})();
