package com.musi.app;

import android.Manifest;
import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.Message;
import android.util.Base64;
import android.util.Log;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.json.JSONArray;
import org.json.JSONObject;

/** Musi for Android. Shows the same screens as the computer app and keeps itself up to date in the same way. */
public class Musi extends Activity {
  private static final String HOST = "app.musi.internal", ROOT = "https://" + HOST, HOME = ROOT + "/home/";
  private static final String API = "https://hhhbawzndqnnigjtlooa.supabase.co", KEY = "sb_publishable_FsCzcqr90f4SuYkeiwg0jg_kKYFv1N4";
  private static final int FILES = 1, MEDIA = 2, PLACE = 3;
  private final Handler ui = new Handler(Looper.getMainLooper());
  private WebView web; private volatile File root; private volatile boolean busy; private boolean fresh;
  private ValueCallback<Uri[]> picking; private PermissionRequest media; private GeolocationPermissions.Callback place; private String placeFor;
  private final Map<Integer, OutputStream> open = new HashMap<Integer, OutputStream>(); private final Map<Integer, Uri> saved = new HashMap<Integer, Uri>(); private int count = 0;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    web = new WebView(this); web.setBackgroundColor(Color.rgb(11, 9, 17)); setContentView(web);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setGeolocationEnabled(true);
    s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setSupportMultipleWindows(true); s.setJavaScriptCanOpenWindowsAutomatically(true);
    CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
    web.addJavascriptInterface(new Shell(), "MusiPhone"); web.setWebViewClient(new Pages()); web.setWebChromeClient(new Chrome());
    load();
  }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
  @Override protected void onPause() { super.onPause(); CookieManager.getInstance().flush(); }
  @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else moveTaskToBack(true); }

  // ---------- Updates ----------
  private File store() { return new File(getFilesDir(), "updates"); }
  private String note(String name) { try { return read(new FileInputStream(new File(store(), name))).trim(); } catch (IOException e) { return ""; } }
  private void note(String name, String value) { store().mkdirs(); try { OutputStream o = new FileOutputStream(new File(store(), name)); try { o.write(value.getBytes(StandardCharsets.UTF_8)); } finally { o.close(); } } catch (IOException e) { Log.e("Musi", "note", e); } }
  private static String read(InputStream i) throws IOException { try { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[8192]; int n; while ((n = i.read(b)) > 0) o.write(b, 0, n); return new String(o.toByteArray(), StandardCharsets.UTF_8); } finally { i.close(); } }
  private static void wipe(File f) { File[] in = f.listFiles(); if (in != null) for (File x : in) wipe(x); f.delete(); }
  private static HttpURLConnection get(String url, int wait) throws IOException { HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection(); c.setConnectTimeout(wait); c.setReadTimeout(wait); c.setRequestProperty("apikey", KEY); if (c.getResponseCode() != 200) { c.disconnect(); throw new IOException("Answer " + c.getResponseCode()); } return c; }
  private static long build(InputStream i) throws Exception { return new JSONObject(read(i)).getLong("build"); }

  private void load() {
    if (busy) return; busy = true;
    web.loadDataWithBaseURL(ROOT + "/__start", "<meta name=viewport content='width=device-width'><style>body{margin:0;height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;background:#0b0911;color:#d8c9f5;font:16px sans-serif}img{width:56vw;max-width:260px}</style><img src='/__own/wordmark.png' alt='Musi'><div id=t>Opening Musi…</div>", "text/html", "utf-8", null);
    new Thread(new Runnable() { public void run() {
      final File next = choose();
      ui.post(new Runnable() { public void run() { root = next; fresh = true; web.loadUrl(HOME); busy = false; if (next != null) watch(next, 0); } });
    } }).start();
  }
  /** The newest copy of Musi: the published update, or the one that came with the app (null). */
  private File choose() {
    long mine = 0; try { mine = build(getAssets().open("web/version.json")); } catch (Exception e) { Log.e("Musi", "own version", e); }
    try {
      JSONArray rows = new JSONArray(read(get(API + "/rest/v1/app_config?key=eq.release&select=value", 6000).getInputStream())); if (rows.length() == 0) return null;
      final JSONObject r = new JSONObject(rows.getJSONObject(0).getString("value")); long build = r.getLong("build"); String id = String.valueOf(build), file = r.getString("file");
      if (build <= mine || id.equals(note("bad.txt"))) return null;
      File dir = new File(store(), id);
      if (!new File(dir, "version.json").isFile()) {
        if (!file.matches("\\d+\\.musi")) throw new IOException("Bad file name");
        final String say = "Updating to Musi " + r.getString("version") + "…";
        ui.post(new Runnable() { public void run() { web.evaluateJavascript("document.getElementById('t').textContent=" + JSONObject.quote(say), null); } });
        File pack = new File(getCacheDir(), "update.musi"), temp = new File(store(), id + ".tmp"); wipe(temp); temp.mkdirs();
        InputStream i = get(API + "/storage/v1/object/public/updates/" + file, 60000).getInputStream(); OutputStream o = new FileOutputStream(pack);
        try { byte[] b = new byte[65536]; int n; while ((n = i.read(b)) > 0) o.write(b, 0, n); } finally { o.close(); i.close(); }
        if (!Pack.sha256(pack).equals(r.getString("sha256"))) throw new IOException("Update file is damaged");
        Pack.unpack(pack, temp, build); pack.delete(); wipe(dir); if (!temp.renameTo(dir)) throw new IOException("Couldn't finish the update");
      }
      note("current.txt", id); File[] all = store().listFiles(); if (all != null) for (File f : all) if (f.isDirectory() && !f.getName().equals(id)) wipe(f);
      return dir;
    } catch (Exception e) {
      Log.w("Musi", "Update check: " + e.getMessage());
      // Offline or a failed download: use the newest update already here.
      try { String id = note("current.txt"); File dir = new File(store(), id); if (!id.isEmpty() && !id.equals(note("bad.txt")) && build(new FileInputStream(new File(dir, "version.json"))) > mine) return dir; } catch (Exception x) { Log.w("Musi", "No saved update"); }
      return null;
    }
  }
  /** If an update doesn't start properly, go back to the copy that came with the app. */
  private void watch(final File dir, final int tries) {
    ui.postDelayed(new Runnable() { public void run() {
      if (root != dir || isDestroyed()) return;
      web.evaluateJavascript("!!document.querySelector('nav,form,[role=dialog]')", new ValueCallback<String>() { public void onReceiveValue(String v) {
        if ("true".equals(v) || root != dir) return;
        if (tries < 60) { watch(dir, tries + 1); return; }
        note("bad.txt", dir.getName()); root = null; fresh = true; web.loadUrl(HOME);
      } });
    } }, 500);
  }

  // ---------- Screens ----------
  private static final Map<String, String> TYPES = new HashMap<String, String>();
  static { String[] t = { "html", "text/html", "js", "text/javascript", "css", "text/css", "json", "application/json", "svg", "image/svg+xml", "png", "image/png", "jpg", "image/jpeg", "ico", "image/x-icon", "woff2", "font/woff2", "woff", "font/woff", "mp3", "audio/mpeg", "txt", "text/plain", "webp", "image/webp" }; for (int i = 0; i < t.length; i += 2) TYPES.put(t[i], t[i + 1]); }
  private InputStream file(File from, String path) {
    try {
      if (from == null) return getAssets().open("web/" + path);
      File f = new File(from, path); return f.isFile() && f.getCanonicalPath().startsWith(from.getCanonicalPath() + File.separator) ? new FileInputStream(f) : null;
    } catch (IOException e) { return null; }
  }
  private WebResourceResponse answer(Uri u) {
    String p = u.getPath() == null ? "" : u.getPath().replaceFirst("^/+", ""); File from = root; int code = 200;
    if (p.equals("__update")) { ui.postDelayed(new Runnable() { public void run() { load(); } }, 50); return reply("text/plain", 200, new ByteArrayInputStream(new byte[0])); }
    if (p.startsWith("__own/")) { from = null; p = p.substring(6); }
    if (p.contains("..")) return reply("text/plain", 403, new ByteArrayInputStream(new byte[0]));
    InputStream i = p.isEmpty() || p.endsWith("/") ? null : file(from, p);
    if (i == null) { String q = p.isEmpty() || p.endsWith("/") ? p + "index.html" : p + "/index.html"; i = file(from, q); if (i != null) p = q; }
    if (i == null) { p = "404.html"; i = file(from, p); code = 404; }
    if (i == null) i = new ByteArrayInputStream(new byte[0]);
    String type = TYPES.get(p.substring(p.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT)); return reply(type == null ? "application/octet-stream" : type, code, i);
  }
  private static WebResourceResponse reply(String type, int code, InputStream i) { Map<String, String> h = new HashMap<String, String>(); h.put("Cache-Control", "no-store"); return new WebResourceResponse(type, type.startsWith("text/") || type.endsWith("json") || type.endsWith("xml") ? "utf-8" : null, code, code == 200 ? "OK" : "Not found", h, i); }
  private void outside(String url) { if (!url.matches("(?s)(https:|mailto:|tel:).*")) return; try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception e) { Toast.makeText(this, "No app can open that link", Toast.LENGTH_SHORT).show(); } }
  private static boolean ours(Uri u) { return u != null && "https".equals(u.getScheme()) && HOST.equals(u.getHost()); }

  private class Pages extends WebViewClient {
    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return ours(r.getUrl()) ? answer(r.getUrl()) : null; }
    @SuppressWarnings("deprecation") @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { if (ours(Uri.parse(url))) return false; outside(url); return true; }
    @Override public void onPageFinished(WebView v, String url) { if (fresh && url.startsWith(HOME)) { fresh = false; v.clearHistory(); } }
  }
  private class Chrome extends WebChromeClient {
    // Links that ask for a new window open in the phone's browser.
    @Override public boolean onCreateWindow(WebView v, boolean dialog, boolean tap, Message m) {
      final WebView t = new WebView(Musi.this);
      t.setWebViewClient(new WebViewClient() { @SuppressWarnings("deprecation") @Override public boolean shouldOverrideUrlLoading(WebView x, String url) { if (ours(Uri.parse(url))) web.loadUrl(url); else outside(url); ui.post(new Runnable() { public void run() { t.destroy(); } }); return true; } });
      ((WebView.WebViewTransport) m.obj).setWebView(t); m.sendToTarget(); return true;
    }
    @Override public void onPermissionRequest(PermissionRequest r) {
      if (!ours(r.getOrigin())) { r.deny(); return; }
      List<String> ask = new ArrayList<String>();
      for (String x : r.getResources()) { String p = need(x); if (p != null && checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) ask.add(p); }
      if (ask.isEmpty()) { give(r); return; }
      if (media != null) media.deny(); media = r; requestPermissions(ask.toArray(new String[0]), MEDIA);
    }
    @Override public void onPermissionRequestCanceled(PermissionRequest r) { if (media == r) media = null; }
    @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback c) {
      if (!ours(Uri.parse(origin))) { c.invoke(origin, false, false); return; }
      if (checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED) { c.invoke(origin, true, false); return; }
      place = c; placeFor = origin; requestPermissions(new String[] { Manifest.permission.ACCESS_COARSE_LOCATION }, PLACE);
    }
    @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams p) {
      if (picking != null) picking.onReceiveValue(null); picking = done;
      List<String> types = new ArrayList<String>(); for (String a : p.getAcceptTypes()) for (String x : a.split(",")) if (x.contains("/")) types.add(x.trim());
      Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(types.size() == 1 ? types.get(0) : "*/*"); if (types.size() > 1) i.putExtra(Intent.EXTRA_MIME_TYPES, types.toArray(new String[0]));
      try { startActivityForResult(Intent.createChooser(i, "Choose a file"), FILES); return true; } catch (Exception e) { picking = null; done.onReceiveValue(null); return true; }
    }
  }
  private static String need(String what) { return PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(what) ? Manifest.permission.RECORD_AUDIO : PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(what) ? Manifest.permission.CAMERA : null; }
  private void give(PermissionRequest r) { List<String> ok = new ArrayList<String>(); for (String x : r.getResources()) { String p = need(x); if (p != null && checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED) ok.add(x); } if (ok.size() == r.getResources().length) r.grant(ok.toArray(new String[0])); else r.deny(); }
  @Override public void onRequestPermissionsResult(int code, String[] p, int[] got) {
    if (code == MEDIA && media != null) { PermissionRequest r = media; media = null; give(r); }
    if (code == PLACE && place != null) { place.invoke(placeFor, got.length > 0 && got[0] == PackageManager.PERMISSION_GRANTED, false); place = null; }
  }
  @Override protected void onActivityResult(int code, int result, Intent d) { if (code != FILES || picking == null) return; Uri u = result == RESULT_OK && d != null ? d.getData() : null; picking.onReceiveValue(u == null ? null : new Uri[] { u }); picking = null; }

  // ---------- Saving files to Downloads ----------
  private class Shell {
    @JavascriptInterface public synchronized int start(String name, String type) {
      int id = ++count; ContentValues v = new ContentValues(); v.put("_display_name", name.replaceAll("[\\\\/:*?\"<>|\\x00-\\x1f]", "").trim()); v.put("mime_type", type.split(";")[0]); v.put("relative_path", "Download/Musi"); v.put("is_pending", 1);
      try { Uri u = getContentResolver().insert(Uri.parse("content://media/external/downloads"), v); open.put(id, getContentResolver().openOutputStream(u)); saved.put(id, u); } catch (Exception e) { Log.e("Musi", "save", e); } return id;
    }
    @JavascriptInterface public synchronized void put(int id, String part) { OutputStream o = open.get(id); if (o != null) try { o.write(Base64.decode(part, Base64.DEFAULT)); } catch (Exception e) { Log.e("Musi", "save", e); open.remove(id); Uri u = saved.remove(id); try { o.close(); } catch (IOException x) { Log.w("Musi", "close"); } if (u != null) getContentResolver().delete(u, null, null); } }
    @JavascriptInterface public synchronized void done(int id) {
      OutputStream o = open.remove(id); Uri u = saved.remove(id); boolean ok = false;
      try { if (o != null) { o.close(); ContentValues v = new ContentValues(); v.put("is_pending", 0); ok = getContentResolver().update(u, v, null, null) > 0; } } catch (Exception e) { Log.e("Musi", "save", e); }
      final String say = ok ? "Saved in Downloads, in the Musi folder" : "That couldn’t be saved"; ui.post(new Runnable() { public void run() { Toast.makeText(Musi.this, say, Toast.LENGTH_LONG).show(); } });
    }
  }
}
