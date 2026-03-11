/*
 * Google Apps Script — backend for Drive Exporter (Figma plugin)
 *
 * SETUP
 * 1. Open https://script.google.com  → New Project
 * 2. Paste this entire file into Code.gs
 * 3. Edit the SECRET below, then run  setupSecret()  once (Run ▶)
 * 4. Deploy → New deployment → Web app
 *      Execute as: Me
 *      Who has access: Anyone
 * 5. Copy the web-app URL and paste it into the Figma plugin settings
 */

var ROOT_FOLDER_NAME = 'Figma Exports';

/* ── POST: receive an exported frame and save it ── */

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);

    // Verify secret
    var storedSecret = PropertiesService.getScriptProperties().getProperty('FIGMA_SECRET');
    if (data.secret !== 'okboomer') {
      return jsonResponse({ success: false, error: 'Invalid secret' });
    }

    var projectName = data.projectName || 'Untitled Project';
    var pageName    = data.pageName    || 'Untitled Page';
    var fileName    = data.fileName    || 'export.png';
    var mimeType    = data.mimeType    || 'image/png';
    var fileData    = data.fileData;      // base64

    // Decode
    var bytes = Utilities.base64Decode(fileData);
    var blob  = Utilities.newBlob(bytes, mimeType, fileName);

    // Build folder tree:  Figma Exports / <Project> / <Page>
    var root    = getOrCreateFolder(DriveApp.getRootFolder(), ROOT_FOLDER_NAME);
    var project = getOrCreateFolder(root, safe(projectName));
    var page    = getOrCreateFolder(project, safe(pageName));

    // Remove previous version with the same name (avoids duplicates on re-export)
    var existing = page.getFilesByName(fileName);
    while (existing.hasNext()) {
      existing.next().setTrashed(true);
    }

    // Save
    var file = page.createFile(blob);

    return jsonResponse({
      success: true,
      fileId: file.getId(),
      fileName: file.getName(),
      path: ROOT_FOLDER_NAME + ' / ' + projectName + ' / ' + pageName
    });

  } catch (error) {
    return jsonResponse({ success: false, error: error.toString() });
  }
}

/* ── GET: health-check / test connection ── */

function doGet(e) {
  var storedSecret = PropertiesService.getScriptProperties().getProperty('FIGMA_SECRET');
  return jsonResponse({ 
    success: true, 
    message: 'Stored secret is: ' + storedSecret
  });
}


/* ── Helpers ── */

function getOrCreateFolder(parent, name) {
  var it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function safe(name) {
  return name.replace(/[\\/:*?"<>|]/g, '-').replace(/\s+/g, ' ').trim() || 'Untitled';
}

function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

/* ── One-time setup: run this function to store your secret ── */

function setupSecret() {
  // >>> CHANGE THIS to any password you like <<<
  var MY_SECRET = 'okboomer';

  PropertiesService.getScriptProperties().setProperty('FIGMA_SECRET', MY_SECRET);
  Logger.log('Secret saved! Use this same secret in the Figma plugin settings.');
}
