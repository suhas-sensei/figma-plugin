figma.showUI(__html__, { width: 400, height: 520, themeColors: true });

// Load saved settings on startup
(async function init() {
  const scriptUrl = (await figma.clientStorage.getAsync('scriptUrl')) || '';
  const secret = (await figma.clientStorage.getAsync('secret')) || '';
  const format = (await figma.clientStorage.getAsync('format')) || 'PNG';
  const scale = (await figma.clientStorage.getAsync('scale')) || 2;

  figma.ui.postMessage({
    type: 'init',
    settings: { scriptUrl, secret, format, scale },
    selectionCount: figma.currentPage.selection.length
  });
})();

// Live-update selection count
figma.on('selectionchange', () => {
  figma.ui.postMessage({
    type: 'selection-changed',
    count: figma.currentPage.selection.length
  });
});

figma.ui.onmessage = async (msg) => {
  switch (msg.type) {

    case 'save-settings': {
      await figma.clientStorage.setAsync('scriptUrl', msg.scriptUrl);
      await figma.clientStorage.setAsync('secret', msg.secret);
      figma.ui.postMessage({ type: 'settings-saved' });
      figma.notify('Settings saved');
      break;
    }

    case 'save-export-prefs': {
      if (msg.format) await figma.clientStorage.setAsync('format', msg.format);
      if (msg.scale) await figma.clientStorage.setAsync('scale', msg.scale);
      break;
    }

    case 'start-export': {
      const nodes = figma.currentPage.selection;

      if (nodes.length === 0) {
        figma.ui.postMessage({ type: 'error', message: 'Select at least one layer to export.' });
        figma.notify('Nothing selected', { error: true });
        return;
      }

      const format = msg.format || 'PNG';
      const scale = parseFloat(msg.scale) || 2;
      const projectName = figma.root.name;
      const pageName = figma.currentPage.name;

      figma.ui.postMessage({ type: 'export-begin', total: nodes.length });

      // Build name-dedup map so duplicate layer names get a suffix
      const nameCount = {};
      for (const node of nodes) {
        const base = sanitize(node.name);
        nameCount[base] = (nameCount[base] || 0) + 1;
      }
      const nameIndex = {};

      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];

        if (!('exportAsync' in node)) {
          figma.ui.postMessage({ type: 'item-skip', index: i, name: node.name });
          continue;
        }

        try {
          const settings = buildExportSettings(format, scale);
          const bytes = await node.exportAsync(settings);

          // Unique file name
          const base = sanitize(node.name);
          let fileName = base;
          if (nameCount[base] > 1) {
            nameIndex[base] = (nameIndex[base] || 0) + 1;
            fileName = base + '-' + nameIndex[base];
          }
          fileName += '.' + format.toLowerCase();

          const mimeMap = {
            PNG: 'image/png',
            JPG: 'image/jpeg',
            SVG: 'image/svg+xml',
            PDF: 'application/pdf'
          };

          figma.ui.postMessage({
            type: 'item-ready',
            index: i,
            total: nodes.length,
            fileName: fileName,
            bytes: bytes,
            mimeType: mimeMap[format],
            projectName: projectName,
            pageName: pageName
          });

          // Small pause so the UI thread can breathe
          await delay(50);

        } catch (err) {
          figma.ui.postMessage({
            type: 'item-error',
            index: i,
            name: node.name,
            error: String(err)
          });
        }
      }

      figma.ui.postMessage({ type: 'export-end' });
      break;
    }

    case 'notify': {
      figma.notify(msg.message, { error: msg.error || false });
      break;
    }

    case 'close': {
      figma.closePlugin();
      break;
    }
  }
};

/* ── helpers ── */

function sanitize(name) {
  return name.replace(/[\\/:*?"<>|]/g, '-').replace(/\s+/g, ' ').trim() || 'untitled';
}

function buildExportSettings(format, scale) {
  switch (format) {
    case 'SVG':
      return { format: 'SVG', svgOutlineText: true, svgIdAttribute: false };
    case 'PDF':
      return { format: 'PDF' };
    default:
      return { format: format, constraint: { type: 'SCALE', value: scale } };
  }
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
