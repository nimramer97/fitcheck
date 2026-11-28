/**
 * Export utilities: PNG download, Print/PDF trigger, and Measurement Summary download.
 */
window.FitCheckExport = (() => {
  function sanitizeFilename(name) {
    return (name || 'fitcheck-room')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  function exportPng(canvas, projectName) {
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sanitizeFilename(projectName)}-plan.png`;
    a.click();
  }

  function downloadSummary(project, analysis) {
    const U = window.FitCheckUnits;
    const unit = project.unit || 'ft';
    const lines = [
      'FITCHECK — ROOM MEASUREMENT & FIT SUMMARY',
      '==========================================',
      `Project: ${project.name}`,
      `Room Type: ${project.roomType}`,
      `Dimensions: ${U.formatLength(project.lengthCm, unit)} × ${U.formatLength(project.widthCm, unit)} (${Math.round(project.lengthCm)} × ${Math.round(project.widthCm)} cm)`,
      `Total Floor Area: ${U.formatArea(analysis.roomAreaCm2, unit)}`,
      `Occupied Area: ${U.formatArea(analysis.occupiedAreaCm2, unit)} (${analysis.occupiedPct.toFixed(1)}%)`,
      `Free Floor Area: ${U.formatArea(analysis.freeAreaCm2, unit)}`,
      '',
      'PLACED FURNITURE:',
    ];

    if (project.items.length === 0) {
      lines.push('  (No furniture placed)');
    } else {
      project.items.forEach((item, idx) => {
        const res = analysis.itemResults.get(item.instanceId);
        const statusText = res ? res.status.toUpperCase() : 'UNKNOWN';
        const issues = res && res.issues.length > 0 ? ` — ${res.issues.join('; ')}` : '';
        lines.push(
          `  ${idx + 1}. ${item.name} | ${U.formatLength(item.lengthCm, unit)} × ${U.formatLength(item.widthCm, unit)} | Rot: ${item.rotation || 0}° | Status: ${statusText}${issues}`
        );
      });
    }

    lines.push('');
    lines.push('Note: Clearance checks are planning guidelines, not building-code certification.');

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sanitizeFilename(project.name)}-summary.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return {
    exportPng,
    downloadSummary,
  };
})();
