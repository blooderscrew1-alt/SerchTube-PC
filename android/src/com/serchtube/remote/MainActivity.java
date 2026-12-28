package com.serchtube.remote;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.ProgressDialog;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.provider.Settings;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebChromeClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import com.google.zxing.BinaryBitmap;
import com.google.zxing.DecodeHintType;
import com.google.zxing.MultiFormatReader;
import com.google.zxing.RGBLuminanceSource;
import com.google.zxing.common.HybridBinarizer;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.net.URL;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Collections;
import java.util.EnumMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import org.json.JSONObject;

/**
 * Contenedor Android de SerchTube Remote.
 *
 * La primera vez busca el host de SerchTube en la red local (puerto 3000).
 * Si lo encuentra, abre el mando a pantalla completa. Si no, permite escribir
 * la IP manualmente. Guarda el host para abrir directo las próximas veces.
 */
public class MainActivity extends Activity {
    private static final int PORT = 3000;
    private static final int REQ_QR_SCAN = 4101;
    private static final int REQ_QR_STORAGE = 4102;
    private static final String PREFS = "serchtube_remote";
    private static final String KEY_HOST = "host";
    private static final String VERSION_URL =
            "https://raw.githubusercontent.com/blooderscrew1-alt/SerchTube-PC/main/public/android-version.json";
    private static final String UPDATE_DIR = "updates";
    private static final String APK_MIME = "application/vnd.android.package-archive";
    private static final int MAX_METADATA_BYTES = 32 * 1024;
    private static final int MAX_APK_BYTES = 150 * 1024 * 1024;
    private static final int BG = Color.rgb(13, 11, 18);
    private static final int FG = Color.rgb(248, 243, 255);
    private static final int MUTED = Color.rgb(180, 170, 200);

    private WebView webView;
    private SharedPreferences prefs;
    private LinearLayout root;
    private Uri qrOutputUri;
    private final Handler retryHandler = new Handler(Looper.getMainLooper());
    private Runnable retryRunnable;
    private String retryOrigin;
    private TextView retryStatus;
    private AlertDialog updateDialog;
    private ProgressDialog updateProgressDialog;
    private boolean updateInProgress;

    /** Datos mínimos del archivo de versión publicado en GitHub. */
    private static final class UpdateInfo {
        final long versionCode;
        final String versionName;
        final String apkUrl;
        final String sha256;
        final String notes;

        UpdateInfo(long versionCode, String versionName, String apkUrl, String sha256, String notes) {
            this.versionCode = versionCode;
            this.versionName = versionName;
            this.apkUrl = apkUrl;
            this.sha256 = sha256;
            this.notes = notes;
        }
    }

    /** Puente que usa el menú de tres puntos del mando para cambiar de host. */
    private class HostBridge {
        @JavascriptInterface
        public void searchAnotherHost() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    prefs.edit().remove(KEY_HOST).apply();
                    discoverHosts(false, null);
                }
            });
        }

        @JavascriptInterface
        public void enterHostManually() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    showSetup("Escribe la dirección del host de SerchTube.", false);
                }
            });
        }

        @JavascriptInterface
        public void scanHostQr() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    MainActivity.this.scanHostQr();
                }
            });
        }

        /** Opción "Buscar actualización" del menú del mando. */
        @JavascriptInterface
        public void checkForUpdates() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    MainActivity.this.checkForUpdates(true);
                }
            });
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        prefs = getSharedPreferences(PREFS, MODE_PRIVATE);
        hideSystemUi();

        String saved = prefs.getString(KEY_HOST, "");
        if (saved != null && saved.length() > 0) {
            checkSavedHost(saved);
        } else {
            discoverHosts(true, null);
        }

        // La comprobación automática es una sola por inicio real de la activity.
        // Una recreación (rotación, cambio de tema, etc.) trae savedInstanceState.
        if (savedInstanceState == null) {
            checkForUpdates(false);
        }
    }

    /** Primer arranque con host guardado: probarlo antes de escanear toda la red. */
    private void checkSavedHost(final String saved) {
        showSetup("Conectando al último host conocido…", true);
        new Thread(new Runnable() {
            @Override
            public void run() {
                final boolean reachable = probeOrigin(saved);
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        if (reachable) {
                            showWeb(saved);
                        } else {
                            discoverHosts(true, saved);
                        }
                    }
                });
            }
        }).start();
    }

    /**
     * Consulta GitHub en segundo plano. Las comprobaciones automáticas son
     * silenciosas si no hay novedades o falla la red; las manuales sí informan
     * del resultado. Solo puede haber una comprobación o descarga activa.
     */
    private void checkForUpdates(final boolean manual) {
        if (updateInProgress) {
            if (manual) Toast.makeText(this, "Ya hay una comprobación o descarga en curso.", Toast.LENGTH_SHORT).show();
            return;
        }
        updateInProgress = true;
        if (manual) showUpdateCheckingDialog();

        new Thread(new Runnable() {
            @Override
            public void run() {
                UpdateInfo found = null;
                String error = null;
                try {
                    found = fetchLatestUpdate();
                } catch (Exception e) {
                    error = e.getMessage();
                }
                final UpdateInfo result = found;
                final String failure = error;
                updateInProgress = false;
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        dismissUpdateDialog();
                        if (isFinishing() || isDestroyed()) return;
                        if (result != null) {
                            showAvailableUpdateDialog(result);
                        } else if (manual && failure != null) {
                            showUpdateError("No se pudo comprobar si hay una actualización. Revisa tu conexión e inténtalo de nuevo.", null, true);
                        } else if (manual) {
                            showUpToDateDialog();
                        }
                    }
                });
            }
        }).start();
    }

    private long currentVersionCode() throws Exception {
        PackageInfo info = getPackageManager().getPackageInfo(getPackageName(), 0);
        return Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode;
    }

    private static boolean isAllowedGitHubHost(String host) {
        if (host == null) return false;
        String h = host.toLowerCase(Locale.ROOT);
        return h.equals("github.com") || h.endsWith(".githubusercontent.com");
    }

    /** Sigue redirecciones solo entre hosts HTTPS de GitHub. */
    private static HttpURLConnection openGitHubConnection(String rawUrl) throws IOException {
        String current = rawUrl;
        for (int redirect = 0; redirect <= 5; redirect++) {
            URL url = new URL(current);
            if (!"https".equalsIgnoreCase(url.getProtocol()) || !isAllowedGitHubHost(url.getHost())) {
                throw new IOException("La dirección de descarga no pertenece a GitHub.");
            }
            HttpURLConnection connection = (HttpURLConnection) url.openConnection();
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(10000);
            connection.setReadTimeout(15000);
            connection.setRequestMethod("GET");
            connection.setRequestProperty("User-Agent", "SerchTubeRemote-Android");
            int code = connection.getResponseCode();
            if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
                String location = connection.getHeaderField("Location");
                connection.disconnect();
                if (location == null || location.length() == 0) {
                    throw new IOException("GitHub devolvió una redirección sin destino.");
                }
                current = new URL(url, location).toString();
                continue;
            }
            return connection;
        }
        throw new IOException("GitHub devolvió demasiadas redirecciones.");
    }

    /** Devuelve la versión publicada si es más nueva; null si ya estamos al día. */
    private UpdateInfo fetchLatestUpdate() throws Exception {
        HttpURLConnection connection = openGitHubConnection(VERSION_URL + "?t=" + System.currentTimeMillis());
        try {
            if (connection.getResponseCode() != 200) throw new IOException("GitHub no respondió correctamente.");
            InputStream input = connection.getInputStream();
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            byte[] buffer = new byte[1024];
            int read;
            try {
                while ((read = input.read(buffer)) > 0) {
                    output.write(buffer, 0, read);
                    if (output.size() > MAX_METADATA_BYTES) throw new IOException("Los datos de versión son demasiado grandes.");
                }
            } finally {
                input.close();
            }

            JSONObject json = new JSONObject(output.toString("UTF-8"));
            long latestCode = json.optLong("versionCode", 0);
            if (latestCode <= currentVersionCode()) return null;

            String latestName = json.optString("versionName", "").trim();
            if (latestName.length() == 0) latestName = String.valueOf(latestCode);
            String apkUrl = json.optString("apkUrl", "").trim();
            URL apk = new URL(apkUrl);
            if (!"https".equalsIgnoreCase(apk.getProtocol()) || !isAllowedGitHubHost(apk.getHost())
                    || !apk.getPath().toLowerCase(Locale.ROOT).endsWith(".apk")) {
                throw new IOException("La dirección del APK no es válida.");
            }
            String sha256 = json.optString("sha256", "").trim().toLowerCase(Locale.ROOT);
            if (!sha256.matches("[0-9a-f]{64}")) {
                throw new IOException("La actualización no incluye una huella SHA-256 válida.");
            }
            String notes = json.optString("notes", "").trim();
            if (notes.length() > 500) notes = notes.substring(0, 500) + "…";
            return new UpdateInfo(latestCode, latestName, apkUrl, sha256, notes);
        } finally {
            connection.disconnect();
        }
    }

    private void showUpdateCheckingDialog() {
        dismissUpdateDialog();
        updateDialog = new AlertDialog.Builder(this)
                .setTitle("Buscando actualizaciones")
                .setMessage("Consultando GitHub…")
                .setCancelable(false)
                .show();
    }

    private void showUpToDateDialog() {
        dismissUpdateDialog();
        String version = "";
        try {
            version = " " + getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
        } catch (Exception ignored) {
        }
        updateDialog = new AlertDialog.Builder(this)
                .setTitle("SerchTube Remote está al día")
                .setMessage("Ya tienes la última versión disponible" + version + ".")
                .setPositiveButton("Cerrar", null)
                .show();
    }

    private void showAvailableUpdateDialog(final UpdateInfo info) {
        dismissUpdateDialog();
        String message = "Hay una nueva versión de SerchTube Remote (" + info.versionName + ").";
        if (info.notes.length() > 0) message += "\n\n" + info.notes;
        message += "\n\nSe descargará directamente desde GitHub y se abrirá el instalador de Android. Tus datos se conservan.";
        updateDialog = new AlertDialog.Builder(this)
                .setTitle("Actualización disponible")
                .setMessage(message)
                .setPositiveButton("Actualizar", new DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(DialogInterface dialog, int which) {
                        startUpdateDownload(info);
                    }
                })
                .setNegativeButton("Más tarde", null)
                .show();
    }

    private void showUpdateError(String message, final UpdateInfo retryDownload, final boolean retryCheck) {
        dismissUpdateDialog();
        AlertDialog.Builder builder = new AlertDialog.Builder(this)
                .setTitle("No se pudo actualizar")
                .setMessage(message)
                .setPositiveButton("Cerrar", null);
        if (retryDownload != null) {
            builder.setNeutralButton("Reintentar", new DialogInterface.OnClickListener() {
                @Override
                public void onClick(DialogInterface dialog, int which) {
                    startUpdateDownload(retryDownload);
                }
            });
        } else if (retryCheck) {
            builder.setNeutralButton("Reintentar", new DialogInterface.OnClickListener() {
                @Override
                public void onClick(DialogInterface dialog, int which) {
                    checkForUpdates(true);
                }
            });
        }
        updateDialog = builder.show();
    }

    private void dismissUpdateDialog() {
        if (updateDialog != null) {
            try {
                if (updateDialog.isShowing()) updateDialog.dismiss();
            } catch (Exception ignored) {
            }
            updateDialog = null;
        }
    }

    private void showDownloadProgressDialog() {
        updateProgressDialog = new ProgressDialog(this);
        updateProgressDialog.setTitle("Descargando actualización");
        updateProgressDialog.setMessage("Conectando con GitHub…");
        updateProgressDialog.setProgressStyle(ProgressDialog.STYLE_HORIZONTAL);
        updateProgressDialog.setMax(100);
        updateProgressDialog.setProgress(0);
        updateProgressDialog.setCancelable(false);
        updateProgressDialog.setCanceledOnTouchOutside(false);
        updateProgressDialog.show();
    }

    private void dismissDownloadProgressDialog() {
        if (updateProgressDialog != null) {
            try {
                if (updateProgressDialog.isShowing()) updateProgressDialog.dismiss();
            } catch (Exception ignored) {
            }
            updateProgressDialog = null;
        }
    }

    private static String formatMegabytes(long bytes) {
        return String.format(Locale.US, "%.1f MB", bytes / (1024.0 * 1024.0));
    }

    private static String sha256Hex(File file) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        InputStream input = new java.io.FileInputStream(file);
        try {
            byte[] buffer = new byte[16384];
            int read;
            while ((read = input.read(buffer)) > 0) digest.update(buffer, 0, read);
        } finally {
            input.close();
        }
        StringBuilder hex = new StringBuilder();
        for (byte b : digest.digest()) hex.append(String.format(Locale.ROOT, "%02x", b & 0xff));
        return hex.toString();
    }

    /** Comprueba integridad, paquete y versión antes de ofrecer el APK al instalador. */
    private void verifyDownloadedApk(File file, UpdateInfo info) throws Exception {
        if (!file.isFile() || file.length() <= 0) throw new IOException("El APK descargado está vacío.");
        if (!info.sha256.equalsIgnoreCase(sha256Hex(file))) {
            throw new IOException("El APK descargado no supera la verificación de integridad.");
        }
        PackageInfo archive = getPackageManager().getPackageArchiveInfo(file.getAbsolutePath(), 0);
        if (archive == null || !getPackageName().equals(archive.packageName)) {
            throw new IOException("El archivo descargado no corresponde a SerchTube Remote.");
        }
        long archiveCode = Build.VERSION.SDK_INT >= 28 ? archive.getLongVersionCode() : archive.versionCode;
        if (archiveCode != info.versionCode) {
            throw new IOException("La versión del APK descargado no coincide con la publicada.");
        }
    }

    private void startUpdateDownload(final UpdateInfo info) {
        if (updateInProgress) return;
        updateInProgress = true;
        showDownloadProgressDialog();

        new Thread(new Runnable() {
            @Override
            public void run() {
                File target = null;
                File part = null;
                String errorMessage = null;
                try {
                    File dir = new File(getFilesDir(), UPDATE_DIR);
                    if (!dir.exists() && !dir.mkdirs()) throw new IOException("No se pudo preparar la carpeta de actualizaciones.");
                    File[] previous = dir.listFiles();
                    if (previous != null) {
                        for (File old : previous) {
                            if (old.isFile()) old.delete();
                        }
                    }
                    String safeName = info.versionName.replaceAll("[^A-Za-z0-9._-]", "_");
                    target = new File(dir, "SerchTubeRemote-" + safeName + ".apk");
                    part = new File(dir, "descarga.apk.part");
                    if (target.exists()) target.delete();
                    if (part.exists()) part.delete();

                    HttpURLConnection connection = openGitHubConnection(info.apkUrl);
                    try {
                        if (connection.getResponseCode() != 200) throw new IOException("GitHub no permitió descargar la actualización.");
                        long total = connection.getContentLengthLong();
                        if (total > MAX_APK_BYTES) throw new IOException("El APK publicado es demasiado grande.");
                        InputStream input = connection.getInputStream();
                        FileOutputStream output = new FileOutputStream(part);
                        try {
                            byte[] buffer = new byte[16384];
                            long downloaded = 0;
                            long lastTick = 0;
                            int read;
                            while ((read = input.read(buffer)) > 0) {
                                downloaded += read;
                                if (downloaded > MAX_APK_BYTES) throw new IOException("El APK publicado es demasiado grande.");
                                output.write(buffer, 0, read);
                                long now = System.currentTimeMillis();
                                if (now - lastTick >= 160 || (total > 0 && downloaded >= total)) {
                                    lastTick = now;
                                    final long done = downloaded;
                                    final long fullSize = total;
                                    final int percent = total > 0 ? (int) Math.min(100, downloaded * 100 / total) : 0;
                                    runOnUiThread(new Runnable() {
                                        @Override
                                        public void run() {
                                            ProgressDialog p = updateProgressDialog;
                                            if (p == null || !p.isShowing() || isFinishing() || isDestroyed()) return;
                                            if (fullSize > 0) {
                                                p.setProgress(percent);
                                                p.setMessage(formatMegabytes(done) + " de " + formatMegabytes(fullSize));
                                            } else {
                                                p.setMessage(formatMegabytes(done));
                                            }
                                        }
                                    });
                                }
                            }
                        } finally {
                            output.close();
                            input.close();
                        }
                    } finally {
                        connection.disconnect();
                    }

                    if (!part.renameTo(target)) throw new IOException("No se pudo guardar el APK descargado.");
                    verifyDownloadedApk(target, info);
                    final File ready = target;
                    updateInProgress = false;
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            dismissDownloadProgressDialog();
                            if (isFinishing() || isDestroyed()) return;
                            showReadyToInstallDialog(info, ready);
                        }
                    });
                } catch (Exception e) {
                    errorMessage = e.getMessage() == null ? "Revisa tu conexión e inténtalo de nuevo." : e.getMessage();
                    if (part != null) part.delete();
                    if (target != null) target.delete();
                    updateInProgress = false;
                    final String message = errorMessage;
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            dismissDownloadProgressDialog();
                            if (isFinishing() || isDestroyed()) return;
                            showUpdateError("No se pudo descargar la actualización. " + message, info, false);
                        }
                    });
                }
            }
        }).start();
    }

    private void showReadyToInstallDialog(final UpdateInfo info, final File file) {
        dismissUpdateDialog();
        updateDialog = new AlertDialog.Builder(this)
                .setTitle("Actualización descargada")
                .setMessage("SerchTube Remote " + info.versionName + " está listo. Pulsa Instalar y confirma en el instalador de Android. Tus datos se conservan.")
                .setPositiveButton("Instalar", new DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(DialogInterface dialog, int which) {
                        installDownloadedApk(file, info);
                    }
                })
                .setNegativeButton("Más tarde", null)
                .show();
    }

    private void installDownloadedApk(final File file, final UpdateInfo info) {
        if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
            Toast.makeText(this, "Activa «Permitir apps desconocidas» para SerchTube Remote y pulsa Instalar otra vez.", Toast.LENGTH_LONG).show();
            try {
                startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
            } catch (Exception e) {
                showUpdateError("No se pudo abrir el permiso de instalación. Actívalo en Ajustes de Android y vuelve a intentarlo.", info, false);
            }
            return;
        }
        try {
            Uri uri = new Uri.Builder()
                    .scheme("content")
                    .authority(UpdateFileProvider.AUTHORITY)
                    .appendPath(UPDATE_DIR)
                    .appendPath(file.getName())
                    .build();
            Intent install = new Intent(Intent.ACTION_VIEW);
            install.setDataAndType(uri, APK_MIME);
            install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            install.setClipData(ClipData.newRawUri("", uri));
            startActivity(install);
        } catch (Exception e) {
            showUpdateError("No se pudo abrir el instalador de Android. Inténtalo de nuevo.", info, false);
        }
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private void hideSystemUi() {
        View decor = getWindow().getDecorView();
        decor.setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
        );
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams params = getWindow().getAttributes();
            params.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(params);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemUi();
    }

    private void showSetup(String message, boolean searching) {
        stopRetry();
        if (webView != null) {
            View parent = (View) webView.getParent();
            if (parent instanceof ViewGroup) {
                ((ViewGroup) parent).removeView(webView);
            }
            webView.destroy();
            webView = null;
        }

        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER_HORIZONTAL);
        root.setBackgroundColor(BG);
        root.setPadding(dp(26), dp(40), dp(26), dp(28));

        TextView brand = new TextView(this);
        brand.setText("SerchTube");
        brand.setTextColor(FG);
        brand.setTextSize(31);
        brand.setGravity(Gravity.CENTER);
        brand.setTypeface(brand.getTypeface(), android.graphics.Typeface.BOLD);
        root.addView(brand);

        TextView remote = new TextView(this);
        remote.setText("REMOTE");
        remote.setTextColor(Color.rgb(220, 38, 38));
        remote.setTextSize(12);
        remote.setLetterSpacing(0.35f);
        remote.setGravity(Gravity.CENTER);
        remote.setPadding(0, 0, 0, dp(26));
        root.addView(remote);

        TextView info = new TextView(this);
        info.setText(message);
        info.setTextColor(MUTED);
        info.setTextSize(14);
        info.setGravity(Gravity.CENTER);
        info.setPadding(0, 0, 0, dp(22));
        root.addView(info);

        EditText input = new EditText(this);
        input.setHint("http://192.168.1.100:3000");
        input.setTextColor(FG);
        input.setHintTextColor(Color.rgb(120, 112, 138));
        input.setTextSize(15);
        input.setSingleLine(true);
        input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        input.setPadding(dp(14), dp(12), dp(14), dp(12));
        String saved = prefs.getString(KEY_HOST, "");
        if (saved != null) input.setText(saved);
        LinearLayout.LayoutParams inputParams = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        inputParams.bottomMargin = dp(14);
        root.addView(input, inputParams);

        Button connect = new Button(this);
        connect.setText("Conectar");
        connect.setAllCaps(false);
        connect.setTextSize(15);
        connect.setTextColor(Color.WHITE);
        connect.setBackgroundColor(Color.rgb(23, 21, 29));
        connect.setPadding(dp(18), dp(12), dp(18), dp(12));
        LinearLayout.LayoutParams buttonParams = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        buttonParams.bottomMargin = dp(10);
        root.addView(connect, buttonParams);

        Button search = new Button(this);
        search.setText(searching ? "Buscando…" : "Buscar automáticamente");
        search.setAllCaps(false);
        search.setTextSize(13);
        search.setTextColor(FG);
        search.setBackgroundColor(Color.rgb(45, 37, 60));
        search.setEnabled(!searching);
        LinearLayout.LayoutParams searchParams = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        searchParams.bottomMargin = dp(10);
        root.addView(search, searchParams);

        Button scanQr = new Button(this);
        scanQr.setText("Escanear QR del host");
        scanQr.setAllCaps(false);
        scanQr.setTextSize(13);
        scanQr.setTextColor(FG);
        scanQr.setBackgroundColor(Color.rgb(35, 50, 74));
        scanQr.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                scanHostQr();
            }
        });
        root.addView(scanQr, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));

        TextView hint = new TextView(this);
        hint.setText("El teléfono y la PC deben estar en la misma red Wi-Fi.");
        hint.setTextColor(Color.rgb(135, 127, 155));
        hint.setTextSize(11);
        hint.setGravity(Gravity.CENTER);
        hint.setPadding(0, dp(18), 0, 0);
        root.addView(hint);

        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(BG);
        scroll.addView(root);
        setContentView(scroll);

        View.OnClickListener doConnect = new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                String host = normalizeHost(input.getText().toString());
                if (host == null) {
                    info.setText("Escribe una dirección válida, por ejemplo http://192.168.1.100:3000");
                    return;
                }
                prefs.edit().putString(KEY_HOST, host).apply();
                showWeb(host);
            }
        };
        connect.setOnClickListener(doConnect);
        search.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                showSetup("Buscando SerchTube en tu red local…", true);
                discoverHosts(true, null);
            }
        });
    }

    private String normalizeHost(String raw) {
        String value = raw == null ? "" : raw.trim();
        if (value.length() == 0) return null;
        if (!value.startsWith("http://") && !value.startsWith("https://")) {
            value = "http://" + value;
        }
        while (value.endsWith("/")) value = value.substring(0, value.length() - 1);
        try {
            URL url = new URL(value);
            if (url.getHost() == null || url.getHost().length() == 0) return null;
            if (url.getPort() == -1) {
                value = url.getProtocol() + "://" + url.getHost() + ":" + PORT;
            }
            return value;
        } catch (Exception e) {
            return null;
        }
    }

    private void scanHostQr() {
        if (Build.VERSION.SDK_INT < 29
                && checkSelfPermission(android.Manifest.permission.WRITE_EXTERNAL_STORAGE)
                != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{
                    android.Manifest.permission.WRITE_EXTERNAL_STORAGE,
                    android.Manifest.permission.READ_EXTERNAL_STORAGE
            }, REQ_QR_STORAGE);
            return;
        }
        launchQrCamera();
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_QR_STORAGE) {
            if (grantResults.length > 0 && grantResults[0] == android.content.pm.PackageManager.PERMISSION_GRANTED) {
                launchQrCamera();
            } else {
                Toast.makeText(this, "Permiso de almacenamiento necesario para escanear el QR.", Toast.LENGTH_LONG).show();
            }
        }
    }

    private void launchQrCamera() {
        try {
            ContentValues values = new ContentValues();
            values.put(MediaStore.Images.Media.DISPLAY_NAME, "serchtube-qr-" + System.currentTimeMillis() + ".jpg");
            values.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
            qrOutputUri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
            if (qrOutputUri == null) throw new IllegalStateException("No se pudo crear la foto");

            Intent intent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            intent.putExtra(MediaStore.EXTRA_OUTPUT, qrOutputUri);
            intent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivityForResult(intent, REQ_QR_SCAN);
        } catch (Exception e) {
            Toast.makeText(this, "No se pudo abrir la cámara para escanear el QR.", Toast.LENGTH_LONG).show();
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != REQ_QR_SCAN) return;

        Uri uri = qrOutputUri;
        qrOutputUri = null;
        if (resultCode == RESULT_OK && uri != null) {
            String text = decodeQrFromUri(uri);
            if (text != null && text.length() > 0) {
                applyQrText(text);
            } else {
                Toast.makeText(this, "No pude leer el QR. Acércalo más y vuelve a intentar.", Toast.LENGTH_LONG).show();
            }
        }
        if (uri != null) {
            try { getContentResolver().delete(uri, null, null); } catch (Exception ignored) {}
        }
    }

    private String decodeQrFromUri(Uri uri) {
        try {
            BitmapFactory.Options bounds = new BitmapFactory.Options();
            bounds.inJustDecodeBounds = true;
            InputStream first = getContentResolver().openInputStream(uri);
            BitmapFactory.decodeStream(first, null, bounds);
            if (first != null) first.close();

            int sample = 1;
            while (bounds.outWidth / sample > 1600 || bounds.outHeight / sample > 1600) {
                sample *= 2;
            }

            BitmapFactory.Options options = new BitmapFactory.Options();
            options.inSampleSize = sample;
            InputStream second = getContentResolver().openInputStream(uri);
            Bitmap bitmap = BitmapFactory.decodeStream(second, null, options);
            if (second != null) second.close();
            if (bitmap == null) return null;

            int width = bitmap.getWidth();
            int height = bitmap.getHeight();
            int[] pixels = new int[width * height];
            bitmap.getPixels(pixels, 0, width, 0, 0, width, height);
            bitmap.recycle();

            RGBLuminanceSource source = new RGBLuminanceSource(width, height, pixels);
            BinaryBitmap binary = new BinaryBitmap(new HybridBinarizer(source));
            Map<DecodeHintType, Object> hints = new EnumMap<>(DecodeHintType.class);
            hints.put(DecodeHintType.TRY_HARDER, Boolean.TRUE);
            return new MultiFormatReader().decode(binary, hints).getText();
        } catch (Exception e) {
            return null;
        }
    }

    private void applyQrText(String text) {
        String origin = null;
        try {
            String raw = text.trim();
            if (raw.startsWith("serchtube://")) {
                Uri parsed = Uri.parse(raw);
                origin = normalizeHost(parsed.getQueryParameter("host"));
            } else if (raw.startsWith("http://") || raw.startsWith("https://")) {
                URL url = new URL(raw);
                int port = url.getPort();
                origin = url.getProtocol() + "://" + url.getHost() + (port > 0 ? ":" + port : "");
            } else {
                origin = normalizeHost(raw);
            }
        } catch (Exception ignored) {
        }

        if (origin == null || origin.length() == 0) {
            Toast.makeText(this, "El QR no contiene una dirección de host válida.", Toast.LENGTH_LONG).show();
            return;
        }

        prefs.edit().putString(KEY_HOST, origin).apply();
        Toast.makeText(this, "Conectando a " + origin, Toast.LENGTH_SHORT).show();
        showWeb(origin);
    }

    private void showWeb(String origin) {
        stopRetry();
        hideSystemUi();
        webView = new WebView(this);
        webView.setBackgroundColor(BG);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        webView.addJavascriptInterface(new HostBridge(), "SerchTubeHost");

        final String hostOrigin = origin;
        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onReceivedError(WebView view, int errorCode, String description, String failingUrl) {
                if (failingUrl != null && failingUrl.equals(view.getUrl())) {
                    // Nunca borrar el host guardado por una caída temporal.
                    showReconnect(hostOrigin, "Se perdió la conexión con el host. Reintentando automáticamente…");
                }
            }
        });

        String url = origin + (origin.contains("?") ? "&" : "?") + "role=satellite&room=serchtube-master&source=apk";
        webView.loadUrl(url);
        setContentView(webView);
    }

    private void stopRetry() {
        retryOrigin = null;
        if (retryRunnable != null) {
            retryHandler.removeCallbacks(retryRunnable);
            retryRunnable = null;
        }
        retryStatus = null;
    }

    /**
     * Pantalla de reconexión: conserva el host, reintenta solo y permite
     * buscar otro host o escanear el QR sin perder la configuración.
     */
    private void showReconnect(final String origin, String message) {
        stopRetry();
        retryOrigin = origin;

        if (webView != null) {
            View parent = (View) webView.getParent();
            if (parent instanceof ViewGroup) {
                ((ViewGroup) parent).removeView(webView);
            }
            webView.destroy();
            webView = null;
        }

        LinearLayout container = new LinearLayout(this);
        container.setOrientation(LinearLayout.VERTICAL);
        container.setGravity(Gravity.CENTER_HORIZONTAL);
        container.setBackgroundColor(BG);
        container.setPadding(dp(26), dp(44), dp(26), dp(24));

        TextView title = new TextView(this);
        title.setText("Reconectando…");
        title.setTextColor(FG);
        title.setTextSize(28);
        title.setTypeface(title.getTypeface(), android.graphics.Typeface.BOLD);
        title.setGravity(Gravity.CENTER);
        container.addView(title);

        retryStatus = new TextView(this);
        retryStatus.setText(message);
        retryStatus.setTextColor(MUTED);
        retryStatus.setTextSize(13);
        retryStatus.setGravity(Gravity.CENTER);
        retryStatus.setPadding(0, dp(10), 0, dp(24));
        container.addView(retryStatus);

        Button retry = new Button(this);
        retry.setText("Reintentar ahora");
        retry.setAllCaps(false);
        retry.setTextSize(14);
        retry.setTextColor(Color.WHITE);
        retry.setBackgroundColor(Color.rgb(23, 21, 29));
        retry.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                tryReconnectNow();
            }
        });
        container.addView(retry, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));

        Button scan = new Button(this);
        scan.setText("Escanear QR del host");
        scan.setAllCaps(false);
        scan.setTextSize(12);
        scan.setTextColor(FG);
        scan.setBackgroundColor(Color.rgb(35, 50, 74));
        scan.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                scanHostQr();
            }
        });
        LinearLayout.LayoutParams scanParams = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        scanParams.topMargin = dp(10);
        container.addView(scan, scanParams);

        Button other = new Button(this);
        other.setText("Buscar otro host");
        other.setAllCaps(false);
        other.setTextSize(12);
        other.setTextColor(MUTED);
        other.setBackgroundColor(Color.TRANSPARENT);
        other.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                discoverHosts(false, null);
            }
        });
        container.addView(other);

        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(BG);
        scroll.addView(container);
        setContentView(scroll);

        scheduleRetry(1800);
    }

    private void scheduleRetry(long delayMs) {
        if (retryOrigin == null) return;
        if (retryRunnable != null) retryHandler.removeCallbacks(retryRunnable);
        retryRunnable = new Runnable() {
            @Override
            public void run() {
                tryReconnectNow();
            }
        };
        retryHandler.postDelayed(retryRunnable, delayMs);
    }

    private void tryReconnectNow() {
        final String origin = retryOrigin;
        if (origin == null) return;
        if (retryStatus != null) retryStatus.setText("Comprobando conexión con " + origin + "…");

        new Thread(new Runnable() {
            @Override
            public void run() {
                final boolean reachable = probeOrigin(origin);
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        if (retryOrigin == null) return;
                        if (reachable) {
                            prefs.edit().putString(KEY_HOST, origin).apply();
                            showWeb(origin);
                        } else {
                            if (retryStatus != null) {
                                retryStatus.setText("El host no responde. Se reintentará automáticamente…");
                            }
                            scheduleRetry(4000);
                        }
                    }
                });
            }
        }).start();
    }

    /**
     * Escanea la red. Si autoConnect=true conecta al primer host disponible;
     * si es false muestra la lista para que el usuario elija.
     */
    private void discoverHosts(final boolean autoConnect, final String preferredOrigin) {
        showSetup("Buscando hosts de SerchTube en tu red…", true);

        final String localIp = getLocalIp();
        if (localIp == null && preferredOrigin == null) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (autoConnect) {
                        showSetup("No encontré una red Wi-Fi. Escribe la IP del host manualmente.", false);
                    } else {
                        showHostList(new ArrayList<String>(), "No encontré una red Wi-Fi. Revisa la conexión Wi‑Fi.");
                    }
                }
            });
            return;
        }

        new Thread(new Runnable() {
            @Override
            public void run() {
                final List<String> found = new ArrayList<>();

                if (preferredOrigin != null && probeOrigin(preferredOrigin) && !found.contains(preferredOrigin)) {
                    found.add(preferredOrigin);
                }

                if (localIp != null) {
                    final String base = localIp.substring(0, localIp.lastIndexOf('.') + 1);
                    ExecutorService pool = Executors.newFixedThreadPool(32);
                    List<Future<String>> futures = new ArrayList<>();
                    for (int i = 1; i <= 254; i++) {
                        final String candidate = base + i;
                        futures.add(pool.submit(new Callable<String>() {
                            @Override
                            public String call() {
                                return probe(candidate) ? "http://" + candidate + ":" + PORT : null;
                            }
                        }));
                    }

                    for (Future<String> future : futures) {
                        try {
                            String result = future.get(1400, TimeUnit.MILLISECONDS);
                            if (result != null && !found.contains(result)) found.add(result);
                        } catch (Exception ignored) {
                        }
                    }
                    pool.shutdownNow();
                }

                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        if (autoConnect) {
                            if (!found.isEmpty()) {
                                String origin = found.get(0);
                                prefs.edit().putString(KEY_HOST, origin).apply();
                                showWeb(origin);
                            } else {
                                String saved = prefs.getString(KEY_HOST, "");
                                if (saved != null && saved.length() > 0) {
                                    showReconnect(saved, "El host no responde. Se reintentará automáticamente…");
                                } else {
                                    showSetup("No pude encontrar el host automáticamente. Escribe su IP.", false);
                                }
                            }
                        } else {
                            String message = found.isEmpty()
                                    ? "No encontré ningún host de SerchTube en esta red."
                                    : "Toca el host al que quieres conectarte.";
                            showHostList(found, message);
                        }
                    }
                });
            }
        }).start();
    }

    /** Lista de hosts encontrados; no conecta hasta que el usuario toca uno. */
    private void showHostList(List<String> hosts, String message) {
        stopRetry();
        if (webView != null) {
            View parent = (View) webView.getParent();
            if (parent instanceof ViewGroup) {
                ((ViewGroup) parent).removeView(webView);
            }
            webView.destroy();
            webView = null;
        }

        LinearLayout container = new LinearLayout(this);
        container.setOrientation(LinearLayout.VERTICAL);
        container.setBackgroundColor(BG);
        container.setPadding(dp(24), dp(34), dp(24), dp(24));

        TextView title = new TextView(this);
        title.setText("Hosts disponibles");
        title.setTextColor(FG);
        title.setTextSize(27);
        title.setTypeface(title.getTypeface(), android.graphics.Typeface.BOLD);
        container.addView(title);

        TextView info = new TextView(this);
        info.setText(message);
        info.setTextColor(MUTED);
        info.setTextSize(13);
        info.setPadding(0, dp(8), 0, dp(18));
        container.addView(info);

        final String saved = prefs.getString(KEY_HOST, "");
        for (final String origin : hosts) {
            Button hostButton = new Button(this);
            String label = origin;
            if (saved != null && saved.equals(origin)) label += "   · último usado";
            hostButton.setText(label);
            hostButton.setAllCaps(false);
            hostButton.setTextSize(13);
            hostButton.setTextColor(FG);
            hostButton.setBackgroundColor(Color.rgb(35, 50, 74));
            hostButton.setPadding(dp(12), dp(10), dp(12), dp(10));
            LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
            params.bottomMargin = dp(8);
            hostButton.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    prefs.edit().putString(KEY_HOST, origin).apply();
                    showWeb(origin);
                }
            });
            container.addView(hostButton, params);
        }

        Button scanQr = new Button(this);
        scanQr.setText("Escanear QR del host");
        scanQr.setAllCaps(false);
        scanQr.setTextSize(13);
        scanQr.setTextColor(FG);
        scanQr.setBackgroundColor(Color.rgb(35, 50, 74));
        scanQr.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                scanHostQr();
            }
        });
        LinearLayout.LayoutParams scanParams = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        scanParams.bottomMargin = dp(8);
        container.addView(scanQr, scanParams);

        Button manual = new Button(this);
        manual.setText("Escribir IP manualmente");
        manual.setAllCaps(false);
        manual.setTextSize(13);
        manual.setTextColor(FG);
        manual.setBackgroundColor(Color.rgb(55, 45, 72));
        manual.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                showSetup("Escribe la dirección del host de SerchTube.", false);
            }
        });
        container.addView(manual);

        Button update = new Button(this);
        update.setText("Buscar actualización");
        update.setAllCaps(false);
        update.setTextSize(13);
        update.setTextColor(FG);
        update.setBackgroundColor(Color.rgb(35, 50, 74));
        update.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                MainActivity.this.checkForUpdates(true);
            }
        });
        LinearLayout.LayoutParams updateParams = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        updateParams.topMargin = dp(8);
        updateParams.bottomMargin = dp(8);
        container.addView(update, updateParams);

        Button rescan = new Button(this);
        rescan.setText("Volver a buscar");
        rescan.setAllCaps(false);
        rescan.setTextSize(12);
        rescan.setTextColor(MUTED);
        rescan.setBackgroundColor(Color.TRANSPARENT);
        rescan.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                discoverHosts(false, null);
            }
        });
        container.addView(rescan);

        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(BG);
        scroll.addView(container);
        setContentView(scroll);
    }

    private boolean probe(String ip) {
        return probeUrl("http://" + ip + ":" + PORT + "/manifest.json");
    }

    private boolean probeOrigin(String origin) {
        try {
            URL url = new URL(origin);
            int port = url.getPort() == -1 ? PORT : url.getPort();
            String base = url.getProtocol() + "://" + url.getHost() + ":" + port + "/manifest.json";
            return probeUrl(base);
        } catch (Exception e) {
            return false;
        }
    }

    private boolean probeUrl(String urlString) {
        HttpURLConnection connection = null;
        try {
            URL url = new URL(urlString);
            connection = (HttpURLConnection) url.openConnection();
            connection.setConnectTimeout(320);
            connection.setReadTimeout(320);
            connection.setRequestMethod("GET");
            connection.setInstanceFollowRedirects(false);
            int code = connection.getResponseCode();
            if (code != 200) return false;
            byte[] buffer = new byte[320];
            int read = connection.getInputStream().read(buffer);
            if (read <= 0) return false;
            String body = new String(buffer, 0, read, "UTF-8");
            return body.contains("SerchTube");
        } catch (Exception e) {
            return false;
        } finally {
            if (connection != null) connection.disconnect();
        }
    }

    private String getLocalIp() {
        try {
            for (NetworkInterface network : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!network.isUp() || network.isLoopback()) continue;
                for (InetAddress address : Collections.list(network.getInetAddresses())) {
                    if (address instanceof Inet4Address && address.isSiteLocalAddress()) {
                        return address.getHostAddress();
                    }
                }
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
            return;
        }
        super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        stopRetry();
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    @Override
    protected void onPause() {
        if (webView != null) webView.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        hideSystemUi();
        if (webView != null) {
            webView.onResume();
            webView.resumeTimers();
        }
    }
}
