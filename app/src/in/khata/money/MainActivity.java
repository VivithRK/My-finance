package in.khata.money;

import android.Manifest;
import android.app.Activity;
import android.app.KeyguardManager;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.DocumentsContract;
import android.util.Base64;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.provider.Settings;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private static final int REQ_SMS = 1, REQ_LOCK = 2, REQ_SAVE = 3, REQ_OPEN = 4, REQ_NOTIF = 5, REQ_PHOTO = 6, REQ_FOLDER = 7;
    private static final long RELOCK_MS = 60000;
    private WebView web;
    private SharedPreferences prefs;
    private boolean unlocked, asking, pageReady;
    private long leftAt;
    private String pendingSave, pendingShare, photoFor;
    private boolean pendingAdd;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        prefs = getSharedPreferences("app", MODE_PRIVATE);
        web = new WebView(this);
        paintBars(prefs.getBoolean("dark", isNight()));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setAllowContentAccess(false);
        s.setAllowFileAccess(false);
        s.setTextZoom(100);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return true; }
            @Override public void onPageFinished(WebView v, String url) { pageReady = true; flushShare(); }
        });
        web.addJavascriptInterface(new Bridge(), "Native");
        setContentView(web);
        takeShare(getIntent());
        web.loadUrl("file:///android_asset/index.html");
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); takeShare(i); flushShare(); }

    private void takeShare(Intent i) {
        if (i != null && Intent.ACTION_SEND.equals(i.getAction())) {
            CharSequence t = i.getCharSequenceExtra(Intent.EXTRA_TEXT);
            if (t != null) pendingShare = t.length() > 5000 ? t.subSequence(0, 5000).toString() : t.toString();
            i.setAction(Intent.ACTION_MAIN);
        }
        if (i != null && i.getBooleanExtra("add", false)) { pendingAdd = true; i.removeExtra("add"); }
    }
    private void flushShare() {
        if (pageReady && pendingShare != null) { emit("shared", pendingShare); pendingShare = null; }
        if (pageReady && pendingAdd) { pendingAdd = false; emit("quickadd", null); }
    }
    private void emit(final String name, final String data) {
        runOnUiThread(new Runnable() { @Override public void run() {
            web.evaluateJavascript("window.onNative&&onNative(" + JSONObject.quote(name) + "," + (data == null ? "null" : quote(data)) + ")", null);
        }});
    }
    /* JSONObject.quote leaves U+2028/9 alone, which older engines reject inside strings. */
    private static String quote(String s) { return JSONObject.quote(s).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029"); }

    private boolean isNight() { return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES; }
    private void paintBars(boolean dark) {
        int c = Color.parseColor(dark ? "#0F1419" : "#F4F6F8");
        web.setBackgroundColor(c);
        getWindow().setStatusBarColor(c); getWindow().setNavigationBarColor(c);
        /* 0x10 = SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR (Android 8+) */
        getWindow().getDecorView().setSystemUiVisibility(dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | 0x10);
    }
    @Override public void onConfigurationChanged(Configuration c) { super.onConfigurationChanged(c); if (pageReady) emit("night", isNight() ? "1" : "0"); }

    /* ---------- App lock: uses the phone's own fingerprint / PIN screen ---------- */
    @SuppressWarnings("deprecation")
    private void requireUnlock() {
        KeyguardManager km = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
        Intent i = km.createConfirmDeviceCredentialIntent("My Finance", "Unlock to see your money");
        if (i == null) { unlocked = true; web.setVisibility(View.VISIBLE); return; } /* phone has no screen lock */
        asking = true;
        web.setVisibility(View.INVISIBLE);
        startActivityForResult(i, REQ_LOCK);
    }
    private void applySecure() {
        if (prefs.getBoolean("lock", false)) getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
    }
    @Override protected void onResume() {
        super.onResume();
        web.onResume();
        applySecure();
        if (prefs.getBoolean("lock", false) && !asking) {
            if (leftAt > 0 && SystemClock.elapsedRealtime() - leftAt > RELOCK_MS) unlocked = false;
            if (!unlocked) requireUnlock();
        }
        if (pageReady) emit("resume", null);
    }
    @Override protected void onStop() { super.onStop(); if (!asking) leftAt = SystemClock.elapsedRealtime(); }
    @Override protected void onPause() { if (pageReady) emit("pause", null); super.onPause(); }

    @Override public void onBackPressed() {
        if (!pageReady) { super.onBackPressed(); return; }
        web.evaluateJavascript("window.onBack?onBack():false", new android.webkit.ValueCallback<String>() {
            @Override public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); }
        });
    }

    @Override protected void onActivityResult(int req, int res, Intent d) {
        super.onActivityResult(req, res, d);
        if (req == REQ_LOCK) {
            asking = false;
            if (res == RESULT_OK) { unlocked = true; leftAt = 0; web.setVisibility(View.VISIBLE); } else finish();
            return;
        }
        Uri u = res == RESULT_OK && d != null ? d.getData() : null;
        if (req == REQ_SAVE) {
            String text = pendingSave; pendingSave = null;
            if (u == null || text == null) { emit("saved", "cancel"); return; }
            try {
                OutputStream o = getContentResolver().openOutputStream(u);
                try { o.write(text.getBytes("UTF-8")); } finally { o.close(); }
                emit("saved", "ok");
            } catch (Exception e) { emit("saved", "error"); }
        } else if (req == REQ_PHOTO) {
            final String id = photoFor; final Uri f = u; photoFor = null;
            if (f == null || id == null) return;
            new Thread(new Runnable() { @Override public void run() { emit(storePhoto(f, id) ? "photo" : "photofail", id); }}).start();
        } else if (req == REQ_FOLDER) {
            if (u == null) return;
            try {
                getContentResolver().takePersistableUriPermission(u, Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                prefs.edit().putString("tree", u.toString()).remove("autofile").remove("autofileB").apply();
                emit("folder", "ok");
            } catch (Exception e) { emit("folder", "error"); }
        } else if (req == REQ_OPEN && u != null) {
            final Uri f = u;
            new Thread(new Runnable() { @Override public void run() {
                try { emit("opened", readAll(getContentResolver().openInputStream(f), 40 * 1024 * 1024)); }
                catch (Throwable e) { emit("openfail", null); }
            }}).start();
        }
    }
    @Override public void onRequestPermissionsResult(int req, String[] p, int[] g) {
        if (req == REQ_SMS) emit("sms", hasSms() ? "granted" : "denied");
        if (req == REQ_NOTIF) emit("notif", Reminders.allowed(this) ? "granted" : "denied");
    }

    private File photoFile(String id) { return new File(getFilesDir(), "r_" + id.replaceAll("[^A-Za-z0-9]", "") + ".jpg"); }
    /* Shrinks the picture, fixes its rotation and keeps a private copy. */
    private boolean storePhoto(Uri u, String id) {
        File t = new File(getCacheDir(), "in.img");
        try {
            InputStream in = getContentResolver().openInputStream(u); FileOutputStream o = new FileOutputStream(t);
            try { byte[] b = new byte[16384]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n); } finally { in.close(); o.close(); }
            BitmapFactory.Options op = new BitmapFactory.Options(); op.inJustDecodeBounds = true;
            BitmapFactory.decodeFile(t.getPath(), op);
            int big = Math.max(op.outWidth, op.outHeight); if (big <= 0) return false;
            op.inJustDecodeBounds = false; op.inSampleSize = 1; while (big / (op.inSampleSize * 2) >= 1400) op.inSampleSize *= 2;
            Bitmap bm = BitmapFactory.decodeFile(t.getPath(), op); if (bm == null) return false;
            int turn = 0; try { int e = new ExifInterface(t.getPath()).getAttributeInt(ExifInterface.TAG_ORIENTATION, 1); turn = e == 6 ? 90 : e == 3 ? 180 : e == 8 ? 270 : 0; } catch (Exception e) { /* no rotation info */ }
            float k = Math.min(1f, 1400f / Math.max(bm.getWidth(), bm.getHeight()));
            Matrix m = new Matrix(); m.postScale(k, k); m.postRotate(turn);
            bm = Bitmap.createBitmap(bm, 0, 0, bm.getWidth(), bm.getHeight(), m, true);
            FileOutputStream out = new FileOutputStream(photoFile(id));
            try { return bm.compress(Bitmap.CompressFormat.JPEG, 80, out); } finally { out.close(); }
        } catch (Throwable e) { return false; } finally { t.delete(); }
    }

    private boolean declaresSms() {
        try {
            PackageInfo p = getPackageManager().getPackageInfo(getPackageName(), PackageManager.GET_PERMISSIONS);
            if (p.requestedPermissions != null) for (String s : p.requestedPermissions) if (Manifest.permission.READ_SMS.equals(s)) return true;
        } catch (Exception e) { /* treat as not declared */ }
        return false;
    }
    private boolean hasSms() { return checkSelfPermission(Manifest.permission.READ_SMS) == PackageManager.PERMISSION_GRANTED; }

    private static String readAll(InputStream in, int max) throws Exception {
        try {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] buf = new byte[16384]; int n;
            while ((n = in.read(buf)) > 0) { o.write(buf, 0, n); if (o.size() > max) throw new Exception("too big"); }
            return o.toString("UTF-8");
        } finally { in.close(); }
    }

    private class Bridge {
        @JavascriptInterface public boolean isNight() { return MainActivity.this.isNight(); }
        @JavascriptInterface public void setDark(final boolean dark) {
            prefs.edit().putBoolean("dark", dark).apply();
            runOnUiThread(new Runnable() { @Override public void run() { paintBars(dark); }});
        }
        @JavascriptInterface public boolean notifOn() { return Reminders.allowed(MainActivity.this); }
        @JavascriptInterface public void askNotif() {
            runOnUiThread(new Runnable() { @Override public void run() {
                if (android.os.Build.VERSION.SDK_INT >= 33) requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, REQ_NOTIF);
                else emit("notif", "granted");
            }});
        }
        /* [{t:millis,title,text}] replaces every reminder set before */
        @JavascriptInterface public void setReminders(String json) { Reminders.replace(MainActivity.this, json); }
        @JavascriptInterface public void setWidget(String spent, String line, String today, int pct) {
            prefs.edit().putString("w1", spent).putString("w2", line).putString("w3", today).putInt("w4", pct).apply();
            Widget.refresh(MainActivity.this);
        }
        @JavascriptInterface public void print() {
            runOnUiThread(new Runnable() { @Override public void run() {
                try { ((PrintManager) getSystemService(Context.PRINT_SERVICE)).print("My Finance report", web.createPrintDocumentAdapter("my-finance-report"), new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build()); }
                catch (Exception e) { emit("printfail", null); }
            }});
        }
        @JavascriptInterface public void pickPhoto(final String id) {
            runOnUiThread(new Runnable() { @Override public void run() {
                photoFor = id;
                try { startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), REQ_PHOTO); }
                catch (Exception e) { emit("photofail", id); }
            }});
        }
        @JavascriptInterface public String photo(String id) {
            File f = photoFile(id); if (!f.exists()) return "";
            try {
                FileInputStream in = new FileInputStream(f); byte[] b = new byte[(int) f.length()]; int n = 0, k;
                try { while (n < b.length && (k = in.read(b, n, b.length - n)) > 0) n += k; } finally { in.close(); }
                return "data:image/jpeg;base64," + Base64.encodeToString(b, Base64.NO_WRAP);
            } catch (Exception e) { return ""; }
        }
        @JavascriptInterface public void dropPhoto(String id) { photoFile(id).delete(); }
        @JavascriptInterface public void dropAllPhotos() { File[] l = getFilesDir().listFiles(); if (l != null) for (File f : l) if (f.getName().startsWith("r_")) f.delete(); }
        @JavascriptInterface public boolean folderSet() { return prefs.contains("tree"); }
        @JavascriptInterface public void pickFolder() {
            runOnUiThread(new Runnable() { @Override public void run() {
                try { startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE), REQ_FOLDER); } catch (Exception e) { emit("folder", "error"); }
            }});
        }
        @JavascriptInterface public void stopFolder() { prefs.edit().remove("tree").remove("autofile").remove("autofileB").apply(); }
        /* Two files take turns, so a failed write never damages the only copy. */
        @JavascriptInterface public boolean autoBackup(String text) {
            String tree = prefs.getString("tree", null); if (tree == null) return false;
            String key = prefs.getBoolean("autoB", false) ? "autofileB" : "autofile";
            try {
                Uri t = Uri.parse(tree), f = null; String saved = prefs.getString(key, null);
                if (saved != null) f = Uri.parse(saved);
                OutputStream o = null;
                if (f != null) try { o = getContentResolver().openOutputStream(f, "wt"); } catch (Exception e) { f = null; }
                if (f == null) {
                    f = DocumentsContract.createDocument(getContentResolver(), DocumentsContract.buildDocumentUriUsingTree(t, DocumentsContract.getTreeDocumentId(t)), "application/json", "autofile".equals(key) ? "my-finance-auto-1.json" : "my-finance-auto-2.json");
                    if (f == null) return false;
                    o = getContentResolver().openOutputStream(f);
                }
                try { o.write(text.getBytes("UTF-8")); } finally { o.close(); }
                prefs.edit().putString(key, f.toString()).putBoolean("autoB", "autofile".equals(key)).apply();
                return true;
            } catch (Exception e) { return false; }
        }
        /* "auto" = can read SMS, "ask" = needs permission, "none" = this build cannot read SMS */
        @JavascriptInterface public String smsState() { return !declaresSms() ? "none" : hasSms() ? "auto" : "ask"; }
        @JavascriptInterface public void askSms() {
            runOnUiThread(new Runnable() { @Override public void run() { requestPermissions(new String[]{Manifest.permission.READ_SMS}, REQ_SMS); }});
        }
        @JavascriptInterface public void openSettings() {
            runOnUiThread(new Runnable() { @Override public void run() {
                startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
            }});
        }
        @JavascriptInterface public int smsMaxId() {
            if (!hasSms()) return 0;
            Cursor c = null;
            try {
                c = getContentResolver().query(Uri.parse("content://sms/inbox"), new String[]{"_id"}, null, null, "_id DESC");
                return c != null && c.moveToFirst() ? c.getInt(0) : 0;
            } catch (Exception e) { return 0; } finally { if (c != null) c.close(); }
        }
        /* Next batch after the given id. Only messages that mention money leave this method. */
        @JavascriptInterface public String readSms(int afterId, int max) {
            JSONObject out = new JSONObject(); JSONArray list = new JSONArray(); Cursor c = null;
            try {
                int last = afterId, seen = 0; boolean more = false;
                if (hasSms()) {
                    c = getContentResolver().query(Uri.parse("content://sms/inbox"), new String[]{"_id", "address", "date", "body"}, "_id > ?", new String[]{String.valueOf(afterId)}, "_id ASC");
                    while (c != null && c.moveToNext()) {
                        if (seen >= max) { more = true; break; }
                        seen++; last = c.getInt(0);
                        String body = c.getString(3); if (body == null) continue;
                        String low = body.toLowerCase(Locale.ROOT);
                        if (!(low.contains("rs") || low.contains("inr") || body.contains("\u20B9") || low.contains("debited") || low.contains("credited"))) continue;
                        JSONObject m = new JSONObject();
                        m.put("address", c.getString(1)); m.put("date", c.getLong(2)); m.put("body", body);
                        list.put(m);
                    }
                }
                out.put("last", last); out.put("seen", seen); out.put("more", more); out.put("list", list);
                return out.toString();
            } catch (Exception e) { return "{\"error\":true}"; } finally { if (c != null) c.close(); }
        }
        @JavascriptInterface public String load() {
            File f = new File(getFilesDir(), "state.json"), old = new File(getFilesDir(), "state.bak");
            try { if (f.exists()) return readAll(new FileInputStream(f), 200 * 1024 * 1024); } catch (Exception e) { /* fall through */ }
            try { if (old.exists()) return readAll(new FileInputStream(old), 200 * 1024 * 1024); } catch (Exception e) { /* nothing saved */ }
            return "";
        }
        /* Write to a temp file first so a crash can never leave a half-written khata. */
        @JavascriptInterface public synchronized boolean save(String json) {
            File dir = getFilesDir(), t = new File(dir, "state.tmp"), f = new File(dir, "state.json"), k = new File(dir, "state.bak");
            try {
                FileOutputStream o = new FileOutputStream(t);
                try { o.write(json.getBytes("UTF-8")); o.getFD().sync(); } finally { o.close(); }
                if (f.exists()) { k.delete(); if (!f.renameTo(k)) return false; }
                return t.renameTo(f);
            } catch (Exception e) { return false; }
        }
        @JavascriptInterface public String loadBackup() {
            try { return readAll(new FileInputStream(new File(getFilesDir(), "state.bak")), 200 * 1024 * 1024); } catch (Exception e) { return ""; }
        }
        @JavascriptInterface public void exportFile(final String name, final String mime, String text) {
            pendingSave = text;
            runOnUiThread(new Runnable() { @Override public void run() {
                try { startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE, name), REQ_SAVE); }
                catch (Exception e) { emit("saved", "error"); }
            }});
        }
        @JavascriptInterface public void importFile() {
            runOnUiThread(new Runnable() { @Override public void run() {
                try { startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), REQ_OPEN); }
                catch (Exception e) { emit("openfail", null); }
            }});
        }
        /* Returns false when the phone has no screen lock to use. */
        @JavascriptInterface public boolean setLock(boolean on) {
            KeyguardManager km = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
            if (on && !km.isKeyguardSecure()) return false;
            prefs.edit().putBoolean("lock", on).apply();
            unlocked = true;
            runOnUiThread(new Runnable() { @Override public void run() { applySecure(); }});
            return true;
        }
        @JavascriptInterface public boolean getLock() { return prefs.getBoolean("lock", false); }
    }
}
