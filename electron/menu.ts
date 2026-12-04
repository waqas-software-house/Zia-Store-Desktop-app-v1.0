// electron/menu.ts — Complete Native VS Code–Style Application Menu Bar with i18n & RBAC
import { Menu, BrowserWindow, app, dialog, type MenuItemConstructorOptions } from 'electron';

export interface AppMenuState {
  theme: 'light' | 'dark' | 'cinematic';
  density: 'comfortable' | 'compact' | 'touch';
  language: 'en' | 'ur';
  roleName: string;
  isAuthenticated: boolean;
  isLocked: boolean;
}

export type MenuActionPayload =
  | { type: 'navigate'; nav: string; subMode?: 'pos' | 'history' }
  | { type: 'pos-action'; action: 'new-invoice' | 'hold-invoice' | 'clear-cart' | 'undo' | 'return-sale' | 'discount' | 'payment' | 'credit-sale' | 'toggle-tier' | 'print-receipt' | 'search-products' }
  | { type: 'ui-theme'; theme: 'light' | 'dark' | 'cinematic' }
  | { type: 'ui-density'; density: 'comfortable' | 'compact' | 'touch' }
  | { type: 'ui-language'; language: 'en' | 'ur' }
  | { type: 'app-action'; action: 'command-palette' | 'lock' | 'logout' | 'backup-now' | 'sync-now' | 'shortcuts' };

const DEFAULT_MENU_STATE: AppMenuState = {
  theme: 'cinematic',
  density: 'comfortable',
  language: 'en',
  roleName: 'Admin',
  isAuthenticated: false,
  isLocked: false,
};

let currentMenuState: AppMenuState = { ...DEFAULT_MENU_STATE };

function sendAction(win: BrowserWindow | null, payload: MenuActionPayload) {
  if (!win || win.isDestroyed()) return;
  win.webContents.send('menu:action', payload);
}

export function getMenuState(): AppMenuState {
  return currentMenuState;
}

export function buildApplicationMenu(
  mainWindow: BrowserWindow | null,
  partialState?: Partial<AppMenuState>
): Menu {
  if (partialState) {
    currentMenuState = { ...currentMenuState, ...partialState };
  }

  const s = currentMenuState;
  const ur = s.language === 'ur';
  const L = (en: string, urdu: string) => (ur ? urdu : en);

  const authed = s.isAuthenticated && !s.isLocked;
  const roleLower = (s.roleName || '').toLowerCase();
  const isAdminOrManager =
    !roleLower || roleLower.includes('admin') || roleLower.includes('owner') || roleLower.includes('manager');

  const template: MenuItemConstructorOptions[] = [
    // 1. FILE
    {
      label: L('&File', 'فائل'),
      submenu: [
        {
          label: L('New Invoice (F1)', 'نیا بل (F1)'),
          enabled: authed,
          click: () => {
            sendAction(mainWindow, { type: 'navigate', nav: 'sales', subMode: 'pos' });
            sendAction(mainWindow, { type: 'pos-action', action: 'new-invoice' });
          },
        },
        {
          label: L('Hold Current Bill (F8)', 'بل ہولڈ کریں (F8)'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'pos-action', action: 'hold-invoice' }),
        },
        {
          label: L('Print Thermal Receipt (F7)', 'رسید پرنٹ کریں (F7)'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'pos-action', action: 'print-receipt' }),
        },
        { type: 'separator' },
        {
          label: L('Backup Database Now', 'ڈیٹابیس بیک اپ بنائیں'),
          enabled: authed && isAdminOrManager,
          click: () => sendAction(mainWindow, { type: 'app-action', action: 'backup-now' }),
        },
        { type: 'separator' },
        {
          label: L('Lock Terminal', 'اسکرین لاک کریں'),
          accelerator: 'CmdOrCtrl+L',
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'app-action', action: 'lock' }),
        },
        {
          label: L('Switch User / Sign Out', 'یوزر تبدیل / لاگ آؤٹ'),
          enabled: s.isAuthenticated,
          click: () => sendAction(mainWindow, { type: 'app-action', action: 'logout' }),
        },
        { type: 'separator' },
        {
          label: L('Exit', 'بند کریں'),
          role: 'quit',
        },
      ],
    },

    // 2. EDIT
    {
      label: L('&Edit', 'ترمیم'),
      submenu: [
        {
          label: L('Undo Cart Change', 'آخری تبدیلی واپس کریں'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'pos-action', action: 'undo' }),
        },
        {
          label: L('Clear Active Cart', 'کارٹ خالی کریں'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'pos-action', action: 'clear-cart' }),
        },
        { type: 'separator' },
        { label: L('Cut', 'کاٹیں'), role: 'cut' },
        { label: L('Copy', 'کاپی کریں'), role: 'copy' },
        { label: L('Paste', 'پیسٹ کریں'), role: 'paste' },
        { label: L('Select All', 'سب منتخب کریں'), role: 'selectAll' },
        { type: 'separator' },
        {
          label: L('Command Palette (Ctrl+K)', 'کمانڈ سرچ (Ctrl+K)'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'app-action', action: 'command-palette' }),
        },
      ],
    },

    // 3. VIEW
    {
      label: L('&View', 'منظر'),
      submenu: [
        {
          label: L('Theme', 'تھیم'),
          submenu: [
            {
              label: L('Classic Light', 'کلاسک لائٹ'),
              type: 'radio',
              checked: s.theme === 'light',
              click: () => sendAction(mainWindow, { type: 'ui-theme', theme: 'light' }),
            },
            {
              label: L('Pro Dark', 'پرو ڈارک'),
              type: 'radio',
              checked: s.theme === 'dark',
              click: () => sendAction(mainWindow, { type: 'ui-theme', theme: 'dark' }),
            },
            {
              label: L('Cinematic 3D Glass (4K Showroom)', 'سینماٹک 3D گلاس'),
              type: 'radio',
              checked: s.theme === 'cinematic',
              click: () => sendAction(mainWindow, { type: 'ui-theme', theme: 'cinematic' }),
            },
          ],
        },
        {
          label: L('Layout Density', 'لے آؤٹ سائز'),
          submenu: [
            {
              label: L('Comfortable', 'آرام دہ'),
              type: 'radio',
              checked: s.density === 'comfortable',
              click: () => sendAction(mainWindow, { type: 'ui-density', density: 'comfortable' }),
            },
            {
              label: L('Compact (High Density)', 'کمپیکٹ'),
              type: 'radio',
              checked: s.density === 'compact',
              click: () => sendAction(mainWindow, { type: 'ui-density', density: 'compact' }),
            },
            {
              label: L('Touchscreen Friendly', 'ٹچ اسکرین'),
              type: 'radio',
              checked: s.density === 'touch',
              click: () => sendAction(mainWindow, { type: 'ui-density', density: 'touch' }),
            },
          ],
        },
        {
          label: L('Language / زبان', 'زبان / Language'),
          submenu: [
            {
              label: 'English (LTR)',
              type: 'radio',
              checked: s.language === 'en',
              click: () => sendAction(mainWindow, { type: 'ui-language', language: 'en' }),
            },
            {
              label: 'اردو (RTL — Jameel Noori Nastaleeq)',
              type: 'radio',
              checked: s.language === 'ur',
              click: () => sendAction(mainWindow, { type: 'ui-language', language: 'ur' }),
            },
          ],
        },
        { type: 'separator' },
        { label: L('Reload Window', 'ری لوڈ کریں'), role: 'reload' },
        { label: L('Zoom In', 'بڑا کریں'), role: 'zoomIn' },
        { label: L('Zoom Out', 'چھوٹا کریں'), role: 'zoomOut' },
        { label: L('Reset Zoom', 'نارمل سائز'), role: 'resetZoom' },
        { type: 'separator' },
        { label: L('Toggle Full Screen', 'فل اسکرین'), role: 'togglefullscreen' },
        { label: L('Toggle Developer Tools', 'ڈیولپر ٹولز'), role: 'toggleDevTools' },
      ],
    },

    // 4. STOCK
    {
      label: L('St&ock', 'اسٹاک'),
      submenu: [
        {
          label: L('Stock & Product Catalog', 'اسٹاک اور مصنوعات'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'navigate', nav: 'stock' }),
        },
        {
          label: L('Daily Rates List', 'روزانہ ریٹ لسٹ'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'navigate', nav: 'rates' }),
        },
        { type: 'separator' },
        {
          label: L('Barcode Studio & Label Printing', 'بارکوڈ اسٹوڈیو'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'navigate', nav: 'barcodes' }),
        },
      ],
    },

    // 5. SALES
    {
      label: L('&Sales', 'سیلز'),
      submenu: [
        {
          label: L('POS Billing Terminal', 'پی او ایس ٹرمینل'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'navigate', nav: 'sales', subMode: 'pos' }),
        },
        {
          label: L('Sales History & Invoices', 'سیلز ہسٹری اور بل'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'navigate', nav: 'sales', subMode: 'history' }),
        },
        { type: 'separator' },
        {
          label: L('Search Products (F3)', 'مصنوعات تلاش کریں (F3)'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'pos-action', action: 'search-products' }),
        },
        {
          label: L('Switch Retail / Wholesale (F4)', 'ریٹیل / ہول سیل تبدیل کریں (F4)'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'pos-action', action: 'toggle-tier' }),
        },
        {
          label: L('Apply Discount (F9)', 'ڈسکاؤنٹ لگائیں (F9)'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'pos-action', action: 'discount' }),
        },
        {
          label: L('Open Payment (F10)', 'ادائیگی کریں (F10)'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'pos-action', action: 'payment' }),
        },
        {
          label: L('Credit Sale (F12)', 'ادھار سیل (F12)'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'pos-action', action: 'credit-sale' }),
        },
        {
          label: L('Return / Reverse Sale (F2)', 'واپسی / ریورس سیل (F2)'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'pos-action', action: 'return-sale' }),
        },
        { type: 'separator' },
        {
          label: L('Customers & Loyalty', 'گاہک اور کھاتے'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'navigate', nav: 'customers' }),
        },
      ],
    },

    // 6. PURCHASE
    {
      label: L('&Purchase', 'خریداری'),
      submenu: [
        {
          label: L('Purchases & Goods Receiving', 'خریداری اور اسٹاک وصولی'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'navigate', nav: 'purchase' }),
        },
        {
          label: L('Suppliers Directory', 'فراہم کار'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'navigate', nav: 'suppliers' }),
        },
      ],
    },

    // 7. ACCOUNTS
    {
      label: L('&Accounts', 'کھاتے'),
      submenu: [
        {
          label: L('Accounts, Ledgers & Financial Statements', 'کھاتے اور مالیاتی رپورٹس'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'navigate', nav: 'accounts' }),
        },
        {
          label: L('Customer Ledgers & Balances', 'گاہکوں کے کھاتے'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'navigate', nav: 'customers' }),
        },
        {
          label: L('Supplier Payables', 'سپلائرز کے کھاتے'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'navigate', nav: 'suppliers' }),
        },
      ],
    },

    // 8. CASH
    {
      label: L('&Cash', 'کیش'),
      submenu: [
        {
          label: L('Cash Book, Inflows & Expenses', 'کیش بک اور اخراجات'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'navigate', nav: 'cash' }),
        },
      ],
    },

    // 9. REGISTER
    {
      label: L('&Register', 'رجسٹر'),
      submenu: [
        {
          label: L('Register Shifts & Reconciliation', 'رجسٹر شفٹس اور کیش کلوزنگ'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'navigate', nav: 'register' }),
        },
      ],
    },

    // 10. STAFF
    {
      label: L('Staf&f', 'اسٹاف'),
      submenu: [
        {
          label: L('Staff, Attendance & Payroll', 'اسٹاف، حاضری اور تنخواہیں'),
          enabled: authed && isAdminOrManager,
          click: () => sendAction(mainWindow, { type: 'navigate', nav: 'staff' }),
        },
      ],
    },

    // 11. REPORTS
    {
      label: L('Repor&ts', 'رپورٹس'),
      submenu: [
        {
          label: L('Executive BI Dashboard & Analytics', 'ایگزیکٹو ڈیش بورڈ اور رپورٹس'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'navigate', nav: 'reports' }),
        },
      ],
    },

    // 12. TOOLS
    {
      label: L('&Tools', 'ٹولز'),
      submenu: [
        {
          label: L('Print Manager & Thermal Templates', 'پرنٹ مینیجر'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'navigate', nav: 'print' }),
        },
        {
          label: L('Android Phone Barcode Scanners', 'اینڈرائیڈ بارکوڈ اسکینر'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'navigate', nav: 'scanners' }),
        },
        {
          label: L('WhatsApp Business Hub', 'واٹس ایپ ہب'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'navigate', nav: 'whatsapp' }),
        },
        { type: 'separator' },
        {
          label: L('Sync Cloud Outbox Now', 'کلاؤڈ سنک کریں'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'app-action', action: 'sync-now' }),
        },
      ],
    },

    // 13. SETTINGS
    {
      label: L('Settin&gs', 'ترتیبات'),
      submenu: [
        {
          label: L('Store Settings, Appearance Studio & Backups', 'اسٹور ترتیبات اور بیک اپ'),
          enabled: authed && isAdminOrManager,
          click: () => sendAction(mainWindow, { type: 'navigate', nav: 'settings' }),
        },
      ],
    },

    // 14. HELP
    {
      label: L('&Help', 'مدد'),
      submenu: [
        {
          label: L('Help & Contact Support', 'مدد اور رابطہ'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'navigate', nav: 'contact' }),
        },
        {
          label: L('Keyboard Shortcuts Reference', 'کی بورڈ شارٹ کٹس'),
          enabled: authed,
          click: () => sendAction(mainWindow, { type: 'app-action', action: 'shortcuts' }),
        },
        { type: 'separator' },
        {
          label: L('About Zia Store Malakand', 'ضیاء اسٹور مالاکنڈ کے بارے میں'),
          click: () => {
            if (!mainWindow || mainWindow.isDestroyed()) return;
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'Zia Store Malakand — POS & ERP',
              message: 'ZIA STORE MALAKAND — Enterprise Retail & Wholesale Management System',
              detail: `Version: ${app.getVersion()}\nOffline-First SQLite + Cloud Sync\nPowered by WAQAS SOFTWARE HOUSE`,
              buttons: ['OK'],
            });
          },
        },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
  return menu;
}
