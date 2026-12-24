using System.Collections.ObjectModel;
using System.Diagnostics;
using System.Globalization;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Threading;

namespace AlTajerPro.Views;

public class WorkspaceTabItem
{
    public string HeaderText { get; set; } = "";
    public UserControl Content { get; set; } = null!;
}

public partial class MainWindow : Window
{
    private readonly ObservableCollection<WorkspaceTabItem> _tabs = new();
    private readonly DispatcherTimer _clockTimer = new();
    private readonly HijriCalendar _hijri = new();
    private bool _sidebarVisible = true;
    private int _salesCounter = 1;

    public MainWindow()
    {
        InitializeComponent();
        MdiTabs.ItemsSource = _tabs;
        MdiTabs.ContentTemplate = BuildContentTemplate();

        var settings = App.Repo.GetSettings();
        TxtFiscalYearHeader.Text = $" | السنة المالية: {settings.FiscalYear}";

        RefreshLicenseBadge();
        RefreshAlerts();
        StartClock();

        // Open default Sales Invoice tab
        OpenSalesTab();
    }

    private static DataTemplate BuildContentTemplate()
    {
        var factory = new FrameworkElementFactory(typeof(ContentPresenter));
        factory.SetBinding(ContentPresenter.ContentProperty, new System.Windows.Data.Binding("Content"));
        return new DataTemplate { VisualTree = factory };
    }

    private void StartClock()
    {
        UpdateClockDisplay();
        _clockTimer.Interval = TimeSpan.FromSeconds(1);
        _clockTimer.Tick += (_, _) => UpdateClockDisplay();
        _clockTimer.Start();
    }

    private void UpdateClockDisplay()
    {
        var now = DateTime.Now;
        TxtClock.Text = now.ToString("hh:mm:ss tt", CultureInfo.InvariantCulture);
        TxtGregorianDate.Text = now.ToString("dddd dd MMMM yyyy", new CultureInfo("ar-EG"));
        var hy = _hijri.GetYear(now);
        var hm = _hijri.GetMonth(now);
        var hd = _hijri.GetDayOfMonth(now);
        TxtHijriDate.Text = $"{hd:00}/{hm:00}/{hy} هـ";
        TxtNumLock.Opacity = Keyboard.IsKeyToggled(Key.NumLock) ? 1.0 : 0.35;
    }

    public void RefreshLicenseBadge()
    {
        var status = App.Licensing.EvaluateLicense();
        TxtLicenseBadge.Text = status.BadgeText;
        BadgeLicense.Background = (SolidColorBrush)new BrushConverter().ConvertFromString(status.BadgeColorHex)!;
    }

    public void RefreshAlerts()
    {
        var alerts = App.Repo.GetDashboardAlerts();
        TxtLowStockAlert.Text = $"أصناف ناقصة: {alerts.LowStockCount}";
        TxtDueTodayAlert.Text = $"أقساط مستحقة اليوم: {alerts.DueInstallmentsTodayCount}";
        TxtOverdueAlert.Text = $"أقساط متأخرة: {alerts.OverdueInstallmentsCount}";
    }

    private void OpenTab(string title, UserControl view, bool allowDuplicate = false)
    {
        if (!allowDuplicate)
        {
            var existing = _tabs.FirstOrDefault(t => t.HeaderText == title);
            if (existing != null)
            {
                MdiTabs.SelectedItem = existing;
                return;
            }
        }

        var item = new WorkspaceTabItem { HeaderText = title, Content = view };
        _tabs.Add(item);
        MdiTabs.SelectedItem = item;
    }

    private void CloseTab(WorkspaceTabItem item)
    {
        _tabs.Remove(item);
    }

    private void CloseTabButton_Click(object sender, RoutedEventArgs e)
    {
        if (sender is Button btn && btn.Tag is WorkspaceTabItem item)
            CloseTab(item);
    }

    private void OpenSalesTab()
    {
        WorkspaceTabItem? tabRef = null;
        var title = $"مبيعات {_salesCounter++}";
        var view = new InvoiceView("Sales", () => { if (tabRef != null) CloseTab(tabRef); }, RefreshAlerts);
        tabRef = new WorkspaceTabItem { HeaderText = title, Content = view };
        _tabs.Add(tabRef);
        MdiTabs.SelectedItem = tabRef;
    }

    private void MenuSales_Click(object sender, RoutedEventArgs e) => OpenSalesTab();

    private void MenuSalesReturn_Click(object sender, RoutedEventArgs e)
    {
        WorkspaceTabItem? tabRef = null;
        var view = new InvoiceView("SalesReturn", () => { if (tabRef != null) CloseTab(tabRef); }, RefreshAlerts);
        tabRef = new WorkspaceTabItem { HeaderText = "مرتجع مبيعات", Content = view };
        _tabs.Add(tabRef);
        MdiTabs.SelectedItem = tabRef;
    }

    private void MenuPurchase_Click(object sender, RoutedEventArgs e)
    {
        WorkspaceTabItem? tabRef = null;
        var view = new InvoiceView("Purchase", () => { if (tabRef != null) CloseTab(tabRef); }, RefreshAlerts);
        tabRef = new WorkspaceTabItem { HeaderText = "مشتريات", Content = view };
        _tabs.Add(tabRef);
        MdiTabs.SelectedItem = tabRef;
    }

    private void MenuPurchaseReturn_Click(object sender, RoutedEventArgs e)
    {
        WorkspaceTabItem? tabRef = null;
        var view = new InvoiceView("PurchaseReturn", () => { if (tabRef != null) CloseTab(tabRef); }, RefreshAlerts);
        tabRef = new WorkspaceTabItem { HeaderText = "مرتجع مشتريات", Content = view };
        _tabs.Add(tabRef);
        MdiTabs.SelectedItem = tabRef;
    }

    private void MenuItems_Click(object sender, RoutedEventArgs e) => OpenTab("بطاقة صنف", new ItemsView());
    private void MenuStocktaking_Click(object sender, RoutedEventArgs e) => OpenTab("جرد المخزن", new StocktakingView());
    private void MenuBarcode_Click(object sender, RoutedEventArgs e) => OpenTab("مولد الباركود", new BarcodePrinterView());
    private void MenuInstallments_Click(object sender, RoutedEventArgs e) => OpenTab("الأقساط المستحقة", new InstallmentsView());
    private void MenuPartners_Click(object sender, RoutedEventArgs e) => OpenTab("كشف حساب", new PartnersView());
    private void MenuVouchers_Click(object sender, RoutedEventArgs e) => OpenTab("السندات والمصروفات", new VouchersView());
    private void MenuPos_Click(object sender, RoutedEventArgs e) => OpenTab("كاشير POS", new PosView());
    private void MenuReports_Click(object sender, RoutedEventArgs e) => OpenTab("التقارير", new ReportsView());
    private void MenuSupport_Click(object sender, RoutedEventArgs e) => OpenTab("الدعم الفني", new SupportSettingsView());

    private void MenuActivation_Click(object sender, RoutedEventArgs e)
    {
        new ActivationWindow(false) { Owner = this }.ShowDialog();
        RefreshLicenseBadge();
    }

    private void BadgeLicense_MouseLeftButtonDown(object sender, MouseButtonEventArgs e)
        => MenuActivation_Click(sender, e);

    private void MenuBackup_Click(object sender, RoutedEventArgs e)
    {
        var path = App.Db.CreateBackup(false);
        MessageBox.Show($"تم حفظ النسخة الاحتياطية في:\n{path}", "نسخ احتياطي", MessageBoxButton.OK, MessageBoxImage.Information);
    }

    private void MenuCalc_Click(object sender, RoutedEventArgs e)
        => Process.Start(new ProcessStartInfo("calc.exe") { UseShellExecute = true });

    private void MenuExit_Click(object sender, RoutedEventArgs e) => Close();

    private void ToolbarSave_Click(object sender, RoutedEventArgs e)
    {
        if (MdiTabs.SelectedItem is WorkspaceTabItem tab && tab.Content is InvoiceView iv)
            iv.BtnSave_Click(sender, e);
    }

    private void ToolbarPrint_Click(object sender, RoutedEventArgs e)
    {
        if (MdiTabs.SelectedItem is WorkspaceTabItem tab && tab.Content is InvoiceView iv)
            iv.BtnPrint_Click(sender, e);
    }

    private void BtnToggleSidebar_Click(object sender, RoutedEventArgs e)
    {
        _sidebarVisible = !_sidebarVisible;
        SidebarPanel.Visibility = _sidebarVisible ? Visibility.Visible : Visibility.Collapsed;
        SidebarColumn.Width = _sidebarVisible ? new GridLength(230) : new GridLength(0);
    }

    private void MainWindow_KeyDown(object sender, KeyEventArgs e)
    {
        if (e.Key == Key.F4)
        {
            if (MdiTabs.SelectedItem is WorkspaceTabItem tab && tab.Content is InvoiceView iv)
                iv.ResetNewInvoice();
            else
                OpenSalesTab();
            e.Handled = true;
        }
        else if (e.Key == Key.F5)
        {
            ToolbarSave_Click(sender, e);
            e.Handled = true;
        }
        else if (e.Key == Key.F12)
        {
            ToolbarPrint_Click(sender, e);
            e.Handled = true;
        }
    }
}
