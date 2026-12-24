'use strict';

/**
 * التاجر برو - AL-TAJER PRO
 * عمليّة التشغيل الرئيسية (Electron Main Process)
 *
 * أهداف هذا الملف:
 *  1) فتح البرنامج بسرعة (بدون شاشة بيضاء + تحميل محلي بالكامل بدون إنترنت).
 *  2) تخزين بيانات البرنامج في مكان ثابت ومستقر (حتى لا تُفقد عند تحديث النسخة).
 *  3) الأمان: عزل كامل عن نظام الملفات من داخل الصفحة (contextIsolation + sandbox).
 */

const { app, BrowserWindow, Menu, protocol, shell, session } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

const APP_ID = 'com.altajerpro.app';
const APP_SCHEME = 'app';
const APP_HOST = 'altajer';
const APP_URL = `${APP_SCHEME}://${APP_HOST}/index.html`;
const APP_TITLE = 'التاجر برو - AL-TAJER PRO';

const ROOT_DIR = __dirname;
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const ICON_PATH = path.join(ROOT_DIR, 'build', 'icon.ico');

/* ------------------------------------------------------------------ *
 * 1) سرعة الفتح: تخزين مؤقت لكود V8 + تعريف هويّة التطبيق مبكراً
 * ------------------------------------------------------------------ */
app.setAppUserModelId(APP_ID);
// تحسين أول إطار مرسوم على ويندوز (تقليل وميض الشاشة عند الفتح)
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');

// يجب تسجيل البروتوكول قبل جهوزية التطبيق حتى يعمل بشكل صحيح
protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: {
      standard: true, // أصل (origin) حقيقي => localStorage دائم وموثوق
      secure: true, // سياق آمن => crypto.subtle و clipboard تعمل
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
      codeCache: true, // كاش الكود => فتح أسرع في المرات التالية
    },
  },
]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
};

/**
 * يقدّم ملفات مجلد dist عبر app://altajer/...
 * (بديل أسرع وأكثر أماناً من file:// — يعطي أصل ثابت للبرنامج فتظل بيانات
 *  localStorage محفوظة عند التحديث، ويعمل crypto/clipboard كسياق آمن)
 */
function registerAppProtocol() {
  protocol.handle(APP_SCHEME, async (request) => {
    try {
      const { pathname } = new URL(request.url);
      let relative = decodeURIComponent(pathname || '/');
      if (!relative || relative === '/') {
        relative = '/index.html';
      }
      const target = path.normalize(path.join(DIST_DIR, relative));
      const insideDist = target === DIST_DIR || target.startsWith(DIST_DIR + path.sep);
      if (!insideDist) {
        return new Response('Forbidden', { status: 403 });
      }
      // القراءة عبر fs تعمل أيضاً داخل ملف app.asar بعد التثبيت
      const data = fs.readFileSync(target);
      const ext = path.extname(target).toLowerCase();
      return new Response(data, {
        status: 200,
        headers: {
          'content-type': MIME_TYPES[ext] || 'application/octet-stream',
          'cache-control': 'no-transform',
        },
      });
    } catch (error) {
      return new Response(`Not found: ${error && error.message ? error.message : 'error'}`, {
        status: 404,
        headers: { 'content-type': 'text/plain; charset=utf-8' },
      });
    }
  });
}

/* ------------------------------------------------------------------ *
 * 2) حفظ حجم وموضع النافذة بين مرات التشغيل
 * ------------------------------------------------------------------ */
function stateFilePath() {
  return path.join(app.getPath('userData'), 'window-state.json');
}

function readWindowState() {
  const fallback = { width: 1366, height: 820, x: undefined, y: undefined, maximized: false };
  try {
    const raw = fs.readFileSync(stateFilePath(), 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;
    const width = Number(parsed.width) > 900 ? Math.round(Number(parsed.width)) : fallback.width;
    const height = Number(parsed.height) > 600 ? Math.round(Number(parsed.height)) : fallback.height;
    return {
      width,
      height,
      x: Number.isInteger(parsed.x) ? parsed.x : undefined,
      y: Number.isInteger(parsed.y) ? parsed.y : undefined,
      maximized: Boolean(parsed.maximized),
    };
  } catch {
    return fallback;
  }
}

function saveWindowState(win) {
  try {
    if (!win || win.isDestroyed()) return;
    const bounds = win.isMaximized() || win.isFullScreen() ? win.getNormalBounds() : win.getBounds();
    fs.mkdirSync(app.getPath('userData'), { recursive: true });
    fs.writeFileSync(
      stateFilePath(),
      JSON.stringify({ ...bounds, maximized: win.isMaximized() }, null, 2),
      'utf8'
    );
  } catch {
    // لا نُفشل الإغلاق أبداً بسبب ملف الحالة
  }
}

/* ------------------------------------------------------------------ *
 * 3) إنشاء النافذة
 * ------------------------------------------------------------------ */
let mainWindow = null;
let usedFileFallback = false;

/** التحميل الاحتياطي المباشر من ملفات dist (لو تعذّر البروتوكول الداخلي لأي سبب) */
function loadFromFiles(win) {
  if (!win || win.isDestroyed() || usedFileFallback) return;
  usedFileFallback = true;
  win.loadFile(path.join(DIST_DIR, 'index.html')).catch(() => {});
}

function loadApp(win) {
  // التحميل الرئيسي عبر البروتوكول الداخلي السريع
  win.loadURL(APP_URL).catch(() => loadFromFiles(win));
}
function createWindow() {
  const state = readWindowState();

  mainWindow = new BrowserWindow({
    width: state.width,
    height: state.height,
    x: state.x,
    y: state.y,
    minWidth: 1024,
    minHeight: 640,
    show: false, // نُظهر النافذة بعد جهوزية الرسم => لا شاشة بيضاء
    backgroundColor: '#0D3342',
    title: APP_TITLE,
    icon: fs.existsSync(ICON_PATH) ? ICON_PATH : undefined,
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      devTools: !app.isPackaged,
      backgroundThrottling: false,
    },
  });

  if (state.maximized) {
    mainWindow.maximize();
  }

  let shown = false;
  const reveal = () => {
    if (shown || !mainWindow || mainWindow.isDestroyed()) return;
    shown = true;
    mainWindow.show();
    mainWindow.focus();
  };

  mainWindow.once('ready-to-show', reveal);
  // حماية إضافية: لا نترك المستخدم أمام نافذة مخفية لو تأخر حدث ready-to-show
  const revealTimer = setTimeout(reveal, 6000);
  mainWindow.on('closed', () => {
    clearTimeout(revealTimer);
    mainWindow = null;
  });

  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
    // -3 = ERR_ABORTED (يحدث عند التنقل الطبيعي) ونتجاهله
    if (errorCode === -3) return;
    console.error('[AL-TAJER PRO] did-fail-load:', errorCode, errorDescription, validatedURL);
    loadFromFiles(mainWindow);
    reveal();
  });

  // حماية أخيرة من شاشة فارغة: نتأكد أن واجهة البرنامج رُسمت فعلاً
  mainWindow.webContents.on('did-finish-load', () => {
    if (usedFileFallback) {
      reveal();
      return;
    }
    mainWindow.webContents
      .executeJavaScript(
        "Boolean(document.getElementById('root') && document.getElementById('root').childElementCount > 0)"
      )
      .then((rendered) => {
        if (!rendered) loadFromFiles(mainWindow);
        reveal();
      })
      .catch(() => {
        loadFromFiles(mainWindow);
        reveal();
      });
  });

  // منع تحميل الصفحات الخارجية داخل البرنامج وفتح الروابط في المتصفح
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      shell.openExternal(url).catch(() => {});
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    const isInternal =
      url.startsWith(`${APP_SCHEME}://${APP_HOST}/`) ||
      url.startsWith(pathToFileURL(DIST_DIR).href) ||
      url.startsWith('about:');
    if (!isInternal) {
      event.preventDefault();
      if (/^https?:\/\//i.test(url)) {
        shell.openExternal(url).catch(() => {});
      }
    }
  });

  // اختصارات مفيدة داخل البرنامج
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    const key = (input.key || '').toLowerCase();

    if (key === 'f11') {
      event.preventDefault();
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
      return;
    }
    if (key === 'f5' || (input.control && key === 'r')) {
      event.preventDefault();
      mainWindow.reload();
      return;
    }
    if (input.control && input.shift && key === 'i') {
      if (app.isPackaged) {
        event.preventDefault(); // أدوات المطورين مغلقة في نسخة المستخدم
      }
    }
  });

  loadApp(mainWindow);
  return mainWindow;
}

/* ------------------------------------------------------------------ *
 * 4) دورة حياة التطبيق
 * ------------------------------------------------------------------ */
const gotSingleInstanceLock = app.requestSingleInstanceLock();

if (!gotSingleInstanceLock) {
  // نسخة أخرى تعمل بالفعل: نُغلق هذه النسخة ونُركّز على النافذة القائمة
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) {
      createWindow();
      return;
    }
    if (mainWindow.isMinimized()) mainWindow.restore();
    if (!mainWindow.isVisible()) mainWindow.show();
    mainWindow.focus();
  });

  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    registerAppProtocol();

    // إلغاء تدقيق الإملاء => بدء أسرع قليلاً واستهلاك أقل للذاكرة
    try {
      session.defaultSession.setSpellCheckerEnabled(false);
    } catch {
      /* ignore */
    }

    // حفظ مكان/حجم النافذة عند الإغلاق
    app.on('before-quit', () => saveWindowState(mainWindow));

    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });

  // أمان إضافي: أي محتوى جديد يُنشأ يبقى معزولاً
  app.on('web-contents-created', (_event, contents) => {
    contents.setWindowOpenHandler(({ url }) => {
      if (/^https?:\/\//i.test(url)) shell.openExternal(url).catch(() => {});
      return { action: 'deny' };
    });
  });
}
