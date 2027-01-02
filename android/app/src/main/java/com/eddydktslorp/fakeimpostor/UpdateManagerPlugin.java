package com.eddydktslorp.fakeimpostor;

import android.Manifest;
import android.app.DownloadManager;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;

@CapacitorPlugin(
    name = "UpdateManager",
    permissions = {
        @Permission(
            alias = "storage",
            strings = { Manifest.permission.WRITE_EXTERNAL_STORAGE }
        )
    }
)
public class UpdateManagerPlugin extends Plugin {

    private static final String PREFS = "fake_impostor_prefs";
    private static final String AUTO_START_KEY = "auto_start_enabled";
    private static final String APK_MIME = "application/vnd.android.package-archive";
    private static final String DOWNLOAD_PREFIX =
        "https://github.com/eddydktslorp/Fake-Impostor/releases/download/";

    private SharedPreferences preferences() {
        return getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private String safeFileName(String raw, String fallback, String extension) {
        String name = raw == null ? "" : raw.trim();
        if (name.isEmpty()) name = fallback;
        name = name.replaceAll("[^A-Za-z0-9._-]", "_");
        if (!name.toLowerCase().endsWith(extension)) {
            name = name + extension;
        }
        return name;
    }

    private String extensionForMime(String mimeType) {
        if ("image/png".equals(mimeType)) return ".png";
        if ("application/json".equals(mimeType)) return ".json";
        return ".bin";
    }

    private boolean validApkUrl(String url) {
        return (
            url != null &&
            url.startsWith(DOWNLOAD_PREFIX) &&
            !url.contains("..") &&
            url.toLowerCase().endsWith(".apk")
        );
    }

    @PluginMethod
    public void downloadUpdate(PluginCall call) {
        String url = call.getString("url");
        if (!validApkUrl(url)) {
            call.reject("El enlace de actualización no pertenece a este proyecto.");
            return;
        }
        String fileName = safeFileName(
            call.getString("fileName"),
            "Fake-Impostor-update.apk",
            ".apk"
        );
        DownloadManager.Request request = new DownloadManager.Request(Uri.parse(url));
        request.setTitle(fileName);
        request.setDescription("Descarga de la actualización de Fake Impostor");
        request.setMimeType(APK_MIME);
        request.setNotificationVisibility(
            DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED
        );
        request.setDestinationInExternalFilesDir(
            getContext(),
            Environment.DIRECTORY_DOWNLOADS,
            fileName
        );
        DownloadManager manager =
            (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
        if (manager == null) {
            call.reject("No hay un gestor de descargas disponible.");
            return;
        }
        File existing = new File(
            getContext().getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS),
            fileName
        );
        if (existing.exists() && !existing.delete()) {
            call.reject("No se pudo reemplazar la descarga anterior.");
            return;
        }
        try {
            long id = manager.enqueue(request);
            JSObject result = new JSObject();
            result.put("downloadId", id);
            result.put("fileName", fileName);
            call.resolve(result);
        } catch (RuntimeException error) {
            call.reject("No se pudo iniciar la descarga.");
        }
    }

    @PluginMethod
    public void getDownloadStatus(PluginCall call) {
        Long id = call.getLong("downloadId");
        if (id == null) {
            call.reject("Falta el identificador de la descarga.");
            return;
        }
        DownloadManager manager =
            (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
        if (manager == null) {
            call.reject("No hay un gestor de descargas disponible.");
            return;
        }
        JSObject result = new JSObject();
        try (Cursor cursor = manager.query(new DownloadManager.Query().setFilterById(id))) {
            if (cursor == null || !cursor.moveToFirst()) {
                result.put("status", "unknown");
                result.put("downloaded", 0);
                result.put("total", 0);
                call.resolve(result);
                return;
            }
            int statusCode = cursor.getInt(
                cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS)
            );
            long downloaded = cursor.getLong(
                cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR)
            );
            long total = cursor.getLong(
                cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES)
            );
            String status = "pending";
            if (statusCode == DownloadManager.STATUS_RUNNING) status = "running";
            else if (statusCode == DownloadManager.STATUS_PAUSED) status = "paused";
            else if (statusCode == DownloadManager.STATUS_SUCCESSFUL) status = "successful";
            else if (statusCode == DownloadManager.STATUS_FAILED) status = "failed";
            result.put("status", status);
            result.put("downloaded", Math.max(0, downloaded));
            result.put("total", total);
            if (statusCode == DownloadManager.STATUS_FAILED) {
                result.put(
                    "reason",
                    cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON))
                );
            }
            call.resolve(result);
        }
    }

    @PluginMethod
    public void installUpdate(PluginCall call) {
        Long id = call.getLong("downloadId");
        String fileName = safeFileName(
            call.getString("fileName"),
            "Fake-Impostor-update.apk",
            ".apk"
        );
        Context context = getContext();
        DownloadManager manager =
            (DownloadManager) context.getSystemService(Context.DOWNLOAD_SERVICE);
        if (id == null || manager == null) {
            call.reject("No hay una descarga lista para instalar.");
            return;
        }
        try (Cursor cursor = manager.query(new DownloadManager.Query().setFilterById(id))) {
            if (cursor == null || !cursor.moveToFirst()) {
                call.reject("La descarga ya no está disponible.");
                return;
            }
            int status = cursor.getInt(
                cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS)
            );
            if (status != DownloadManager.STATUS_SUCCESSFUL) {
                call.reject("La descarga todavía no ha terminado.");
                return;
            }
        }
        File apk = new File(context.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), fileName);
        if (!apk.isFile()) {
            call.reject("No se encontró el APK descargado.");
            return;
        }
        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
            !context.getPackageManager().canRequestPackageInstalls()
        ) {
            Intent settings = new Intent(
                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:" + context.getPackageName())
            );
            settings.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(settings);
            JSObject result = new JSObject();
            result.put("status", "permission_required");
            call.resolve(result);
            return;
        }
        try {
            Uri contentUri = FileProvider.getUriForFile(
                context,
                context.getPackageName() + ".fileprovider",
                apk
            );
            Intent installer = new Intent(Intent.ACTION_VIEW);
            installer.setDataAndType(contentUri, APK_MIME);
            installer.setClipData(ClipData.newRawUri(fileName, contentUri));
            installer.addFlags(
                Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK
            );
            context.startActivity(Intent.createChooser(installer, "Instalar Fake Impostor"));
            JSObject result = new JSObject();
            result.put("status", "started");
            call.resolve(result);
        } catch (RuntimeException error) {
            call.reject("No se pudo abrir el instalador de Android.");
        }
    }

    @PluginMethod
    public void saveFile(PluginCall call) {
        if (
            Build.VERSION.SDK_INT < Build.VERSION_CODES.Q &&
            getPermissionState("storage") != PermissionState.GRANTED
        ) {
            requestPermissionForAlias("storage", call, "storagePermissionCallback");
            return;
        }
        writeFileToDownloads(call);
    }

    @PermissionCallback
    private void storagePermissionCallback(PluginCall call) {
        if (getPermissionState("storage") == PermissionState.GRANTED) {
            writeFileToDownloads(call);
        } else {
            call.reject("Sin permiso para guardar archivos en Descargas.");
        }
    }

    private void writeFileToDownloads(PluginCall call) {
        String base64 = call.getString("base64");
        if (base64 == null) {
            call.reject("No hay contenido para guardar.");
            return;
        }
        String mimeType = call.getString("mimeType", "application/octet-stream");
        String fileName = safeFileName(
            call.getString("fileName"),
            "archivo" + extensionForMime(mimeType),
            extensionForMime(mimeType)
        );
        byte[] bytes;
        try {
            bytes = Base64.decode(base64, Base64.DEFAULT);
        } catch (IllegalArgumentException error) {
            call.reject("El contenido del archivo no es válido.");
            return;
        }
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                saveWithMediaStore(fileName, mimeType, bytes, call);
            } else {
                saveLegacy(fileName, mimeType, bytes, call);
            }
        } catch (IOException | SecurityException error) {
            call.reject("No se pudo guardar el archivo en Descargas.");
        }
    }

    private void saveWithMediaStore(
        String fileName,
        String mimeType,
        byte[] bytes,
        PluginCall call
    ) throws IOException {
        Context context = getContext();
        ContentResolver resolver = context.getContentResolver();
        ContentValues values = new ContentValues();
        values.put(MediaStore.MediaColumns.DISPLAY_NAME, fileName);
        values.put(MediaStore.MediaColumns.MIME_TYPE, mimeType);
        values.put(
            MediaStore.MediaColumns.RELATIVE_PATH,
            Environment.DIRECTORY_DOWNLOADS + "/Fake Impostor"
        );
        values.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri collection = MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
        Uri uri = resolver.insert(collection, values);
        if (uri == null) {
            throw new IOException("MediaStore no devolvió un destino.");
        }
        boolean finished = false;
        try (OutputStream stream = resolver.openOutputStream(uri)) {
            if (stream == null) throw new IOException("No se pudo abrir el destino.");
            stream.write(bytes);
            stream.flush();
            finished = true;
        } finally {
            if (!finished) resolver.delete(uri, null, null);
        }
        values.clear();
        values.put(MediaStore.MediaColumns.IS_PENDING, 0);
        resolver.update(uri, values, null, null);
        JSObject result = new JSObject();
        result.put("uri", uri.toString());
        result.put("displayName", fileName);
        result.put("location", "Descargas/Fake Impostor");
        call.resolve(result);
    }

    private void saveLegacy(
        String fileName,
        String mimeType,
        byte[] bytes,
        PluginCall call
    ) throws IOException {
        File directory = new File(
            Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS),
            "Fake Impostor"
        );
        if (!directory.exists() && !directory.mkdirs()) {
            throw new IOException("No se pudo crear la carpeta de descargas.");
        }
        File destination = new File(directory, fileName);
        try (FileOutputStream stream = new FileOutputStream(destination)) {
            stream.write(bytes);
            stream.flush();
        }
        MediaScannerConnection.scanFile(
            getContext(),
            new String[] { destination.getAbsolutePath() },
            new String[] { mimeType },
            null
        );
        JSObject result = new JSObject();
        result.put("uri", Uri.fromFile(destination).toString());
        result.put("displayName", fileName);
        result.put("location", "Descargas/Fake Impostor");
        call.resolve(result);
    }

    @PluginMethod
    public void setAutoStart(PluginCall call) {
        Boolean enabled = call.getBoolean("enabled");
        if (enabled == null) {
            call.reject("Falta indicar si el inicio automático queda activado.");
            return;
        }
        preferences().edit().putBoolean(AUTO_START_KEY, enabled).apply();
        JSObject result = new JSObject();
        result.put("enabled", enabled);
        call.resolve(result);
    }

    @PluginMethod
    public void getAutoStart(PluginCall call) {
        JSObject result = new JSObject();
        result.put("enabled", preferences().getBoolean(AUTO_START_KEY, false));
        call.resolve(result);
    }
}
