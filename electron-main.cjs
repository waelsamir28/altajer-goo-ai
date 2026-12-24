const { app, BrowserWindow } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    autoHideMenuBar: true, // لإخفاء شريط القوائم العلوي ليبدو كبرنامج احترافي
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  // تحميل ملفات الموقع المبنية من مجلد dist
  win.loadFile(path.join(__dirname, 'dist', 'index.html'));
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
