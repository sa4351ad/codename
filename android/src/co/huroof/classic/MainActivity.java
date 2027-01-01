package co.huroof.classic;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.graphics.Rect;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkRequest;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Vibrator;
import android.util.Log;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewTreeObserver;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONException;

/** نافذة واحدة بملء الشاشة. الواجهة كلها داخل التطبيق (assets/web)، والخادم للغرف فقط. */
public class MainActivity extends Activity {
  static final String TAG = "Huroof", HOST = "7c.7sa.co", ORIGIN = "https://" + HOST;
  private WebView web;
  private FrameLayout root;
  private Vibrator vibrator;
  private ConnectivityManager net;
  private ConnectivityManager.NetworkCallback netWatch;
  private final Set<String> networks = new HashSet<String>();
  private volatile boolean volumeBuzz = false;
  private int keyboard = 0;
  private final Rect cut = new Rect();

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    vibrator = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
    setVolumeControlStream(AudioManager.STREAM_MUSIC);
    useWholeScreen();
    root = new FrameLayout(this);
    root.setBackgroundColor(Color.rgb(0x2b, 0x45, 0x90));
    setContentView(root);
    watchInsets();
    openWeb(startUrl(getIntent()));
    fullscreen();
    watchNetwork();
  }

  private void openWeb(String url) {
    try { web = new WebView(this); }
    catch (RuntimeException e) { // الجهاز بلا محرك عرض
      Log.e(TAG, "no webview", e); needWebView(); return;
    }
    Matcher engine = Pattern.compile("Chrome/(\\d+)").matcher(web.getSettings().getUserAgentString());
    if (engine.find() && Integer.parseInt(engine.group(1)) < 79) { web.destroy(); web = null; needWebView(); return; }
    web.setBackgroundColor(Color.rgb(0x2b, 0x45, 0x90));
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.setHapticFeedbackEnabled(false);
    web.setOnLongClickListener(new View.OnLongClickListener() { @Override public boolean onLongClick(View v) { WebView.HitTestResult h = web.getHitTestResult(); return h == null || h.getType() != WebView.HitTestResult.EDIT_TEXT_TYPE; } });
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
    s.setTextZoom(100); s.setSupportZoom(false); s.setUseWideViewPort(true); s.setLoadWithOverviewMode(true);
    s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setSupportMultipleWindows(false);
    web.addJavascriptInterface(new Bridge(), "HuroofNative");
    web.setWebViewClient(new Client());
    web.setWebChromeClient(new WebChromeClient() { @Override public boolean onConsoleMessage(ConsoleMessage m) { Log.i(TAG, "js: " + m.message()); return true; } });
    root.addView(web, 0, new FrameLayout.LayoutParams(-1, -1));
    web.requestFocus();
    web.loadUrl(url);
  }

  private void needWebView() {
    TextView t = new TextView(this); t.setText("يحتاج التطبيق إلى إصدار أحدث من «Android System WebView». ثبّته أو حدّثه من متجر Play، ثم افتح التطبيق.");
    t.setTextColor(Color.WHITE); t.setTextSize(22); t.setPadding(60, 120, 60, 60); root.addView(t);
  }

  /** رابط غرفة من رمز الانضمام يفتح التطبيق عليها مباشرة */
  private static String startUrl(Intent i) {
    Uri u = i == null ? null : i.getData();
    return u != null && "https".equals(u.getScheme()) && HOST.equals(u.getHost()) ? u.toString() : ORIGIN + "/";
  }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); if (i.getData() != null && web != null) web.loadUrl(startUrl(i)); }

  // ---------- ملء الشاشة واللف ----------
  private void useWholeScreen() {
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON | WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED);
    if (Build.VERSION.SDK_INT >= 28) try { // استعمال مساحة الكاميرا الأمامية بدل شريط أسود
      WindowManager.LayoutParams p = getWindow().getAttributes();
      WindowManager.LayoutParams.class.getField("layoutInDisplayCutoutMode").setInt(p, 1); getWindow().setAttributes(p);
    } catch (Exception e) { Log.w(TAG, "cutout", e); }
  }
  private void fullscreen() {
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
  }
  @Override public void onWindowFocusChanged(boolean has) { super.onWindowFocusChanged(has); if (has) fullscreen(); }

  /** يبعد المحتوى عن الكاميرا الأمامية وعن لوحة المفاتيح، في كل اتجاه */
  private void watchInsets() {
    root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
      @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
        cut.setEmpty();
        if (Build.VERSION.SDK_INT >= 28) try {
          Object c = WindowInsets.class.getMethod("getDisplayCutout").invoke(in);
          if (c != null) cut.set(edge(c, "Left"), edge(c, "Top"), edge(c, "Right"), edge(c, "Bottom"));
        } catch (Exception e) { Log.w(TAG, "insets", e); }
        pad(); return in.consumeSystemWindowInsets();
      }
    });
    final View decor = getWindow().getDecorView();
    decor.getViewTreeObserver().addOnGlobalLayoutListener(new ViewTreeObserver.OnGlobalLayoutListener() {
      @Override public void onGlobalLayout() {
        Rect seen = new Rect(); decor.getWindowVisibleDisplayFrame(seen); int h = decor.getHeight(), hidden = h - seen.bottom, k = hidden > h / 6 ? hidden : 0;
        if (k != keyboard) { keyboard = k; pad(); if (k == 0) fullscreen(); }
      }
    });
  }
  private static int edge(Object cutout, String side) throws Exception { return ((Integer) cutout.getClass().getMethod("getSafeInset" + side).invoke(cutout)).intValue(); }
  private void pad() { root.setPadding(cut.left, cut.top, cut.right, Math.max(cut.bottom, keyboard)); }

  // ---------- الشبكة ----------
  private void watchNetwork() {
    net = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
    netWatch = new ConnectivityManager.NetworkCallback() {
      @Override public void onAvailable(Network n) { synchronized (networks) { networks.add(n.toString()); } event("app:online"); }
      @Override public void onLost(Network n) { boolean none; synchronized (networks) { networks.remove(n.toString()); none = networks.isEmpty(); } event(none ? "app:offline" : "app:online"); }
    };
    try { net.registerNetworkCallback(new NetworkRequest.Builder().addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET).build(), netWatch); }
    catch (RuntimeException e) { Log.w(TAG, "network", e); netWatch = null; }
  }

  private void event(final String name) {
    runOnUiThread(new Runnable() { @Override public void run() { if (web != null) web.evaluateJavascript("window.dispatchEvent(new Event('" + name + "'))", null); } });
  }

  // ---------- دورة الحياة والأزرار ----------
  @Override protected void onPause() { event("app:pause"); super.onPause(); }
  @Override protected void onResume() { super.onResume(); fullscreen(); event("app:resume"); }
  @Override protected void onDestroy() {
    if (netWatch != null) net.unregisterNetworkCallback(netWatch);
    if (web != null) { root.removeView(web); web.destroy(); web = null; }
    super.onDestroy();
  }
  @Override public void onBackPressed() { if (web == null) super.onBackPressed(); else event("app:back"); }
  @Override public boolean dispatchKeyEvent(KeyEvent e) {
    int k = e.getKeyCode();
    if (volumeBuzz && (k == KeyEvent.KEYCODE_VOLUME_UP || k == KeyEvent.KEYCODE_VOLUME_DOWN)) { if (e.getAction() == KeyEvent.ACTION_DOWN && e.getRepeatCount() == 0) event("app:buzz"); return true; }
    return super.dispatchKeyEvent(e);
  }

  private void vibrate(long[] on, int strength) {
    if (vibrator == null || !vibrator.hasVibrator()) return;
    long[] t = new long[on.length + 1]; System.arraycopy(on, 0, t, 1, on.length); // الأول انتظار
    AudioAttributes a = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
    if (Build.VERSION.SDK_INT >= 26) try {
      int[] amp = new int[t.length]; for (int i = 1; i < amp.length; i += 2) amp[i] = strength > 1 ? 255 : 90;
      Class<?> fx = Class.forName("android.os.VibrationEffect");
      Object w = fx.getMethod("createWaveform", long[].class, int[].class, int.class).invoke(null, t, amp, Integer.valueOf(-1));
      Vibrator.class.getMethod("vibrate", fx, AudioAttributes.class).invoke(vibrator, w, a); return;
    } catch (Exception e) { Log.w(TAG, "vibrate", e); }
    vibrator.vibrate(t, -1, a);
  }

  /** ما تستدعيه الواجهة من الجهاز */
  private final class Bridge {
    @JavascriptInterface public void vibrate(String ms, int strength) {
      try { JSONArray j = new JSONArray(ms); int n = Math.min(j.length(), 20); if (n == 0) return; long[] t = new long[n]; for (int i = 0; i < n; i++) t[i] = Math.max(0, Math.min(1000, j.getLong(i))); MainActivity.this.vibrate(t, strength); }
      catch (JSONException e) { Log.w(TAG, "pattern", e); }
    }
    @JavascriptInterface public void keepAwake(final boolean on) { runOnUiThread(new Runnable() { @Override public void run() { if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); } }); }
    @JavascriptInterface public void orientation(final String mode) { runOnUiThread(new Runnable() { @Override public void run() { setRequestedOrientation("land".equals(mode) ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE : "port".equals(mode) ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT : ActivityInfo.SCREEN_ORIENTATION_FULL_SENSOR); } }); }
    @JavascriptInterface public void volumeKey(boolean on) { volumeBuzz = on; }
    @JavascriptInterface public void exit() { runOnUiThread(new Runnable() { @Override public void run() { finish(); } }); }
    @JavascriptInterface public void share(final String text) { runOnUiThread(new Runnable() { @Override public void run() { try { startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null)); } catch (RuntimeException e) { Log.w(TAG, "share", e); } } }); }
    @JavascriptInterface public String paste() {
      try { ClipData c = ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).getPrimaryClip(); CharSequence t = c == null || c.getItemCount() == 0 ? null : c.getItemAt(0).coerceToText(MainActivity.this); return t == null ? "" : t.toString(); }
      catch (RuntimeException e) { return ""; }
    }
    @JavascriptInterface public String version() { try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return ""; } }
  }

  /** يقدّم الواجهة من داخل التطبيق، فتفتح بلا شبكة وبلا انتظار الخادم */
  private final class Client extends WebViewClient {
    private final Map<String, String> types = new HashMap<String, String>();
    Client() { String[][] t = {{"html", "text/html"}, {"js", "text/javascript"}, {"css", "text/css"}, {"svg", "image/svg+xml"}, {"png", "image/png"}, {"jpg", "image/jpeg"}, {"webp", "image/webp"}, {"woff2", "font/woff2"}, {"woff", "font/woff"}, {"txt", "text/plain"}}; for (String[] x : t) types.put(x[0], x[1]); }

    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
      Uri u = r.getUrl(); String p = u.getPath();
      if (!HOST.equals(u.getHost()) || p == null || p.startsWith("/socket.io")) return null;
      int slash = p.lastIndexOf('/'), dot = p.lastIndexOf('.'); boolean file = dot > slash;
      String name = file ? p.substring(1) : "index.html", type = types.get(name.substring(name.lastIndexOf('.') + 1));
      try { InputStream in = getAssets().open("web/" + name); return reply(200, "OK", type == null ? "application/octet-stream" : type, in); }
      catch (IOException e) { return reply(404, "Not Found", "text/plain", new ByteArrayInputStream(new byte[0])); }
    }
    private WebResourceResponse reply(int code, String why, String type, InputStream in) {
      Map<String, String> h = new HashMap<String, String>(); h.put("Cache-Control", "no-store");
      return new WebResourceResponse(type, type.startsWith("text/") || type.endsWith("xml") ? "utf-8" : null, code, why, h, in);
    }
    @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
      Uri u = Uri.parse(url); if (HOST.equals(u.getHost())) return false;
      String s = u.getScheme(); if ("https".equals(s) || "mailto".equals(s)) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (RuntimeException e) { Log.w(TAG, "open", e); }
      return true;
    }
    @Override public void onPageFinished(WebView v, String url) { Log.i(TAG, "loaded " + Uri.parse(url).getPath()); }
    /** أغلق النظام محرك العرض لتوفير الذاكرة: نعيد فتحه، والواجهة تعود إلى الغرفة بنفسها */
    public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
      Log.w(TAG, "renderer gone"); if (web != null) { root.removeView(web); web.destroy(); web = null; } openWeb(ORIGIN + "/"); return true;
    }
  }
}
