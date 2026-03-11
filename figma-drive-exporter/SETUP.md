# Figma → Google Drive Exporter Setup

## Step 1 — Deploy the backend (free, ~3 min)

1. Go to [script.google.com](https://script.google.com) → **New Project**
2. Delete any code in the editor and paste the entire contents of `Code.gs` (included in this folder)
3. In the `setupSecret` function at the bottom, change the secret to any password you want:
   ```js
   var MY_SECRET = 'your-secret-here';
   ```
4. Also find this line in `doPost` and put the **same secret** there:
   ```js
   if (data.secret !== 'your-secret-here') {
   ```
5. Click the function dropdown (next to Run/Debug) → select **`setupSecret`** → click **Run**
6. Authorize when prompted (click through the "unsafe" warning — it's your own script)
7. Click **Deploy → New deployment**
8. Select type: **Web app**
9. Execute as: **Me** | Who has access: **Anyone**
10. Click **Deploy** → copy the **Web app URL**

## Step 2 — Install the Figma plugin (~1 min)

1. In Figma → **Plugins → Development → Import plugin from manifest**
2. Select the `manifest.json` file from the plugin folder
3. Run the plugin → it shows the setup screen
4. Paste your **Web app URL** and your **secret**
5. Click **Test** — should say "Connection successful"
6. Click **Save & Continue**

## Step 3 — Use it

1. Select any frames/layers in Figma
2. Run the plugin (**Plugins → Development → Drive Exporter**)
3. Pick format (PNG / JPG / SVG / PDF) and scale
4. Click **Export to Google Drive**
5. Files appear in your Drive under:
   ```
   Figma Exports / ProjectName / PageName
   ```

Re-exporting the same frames replaces the old files (no duplicates).
