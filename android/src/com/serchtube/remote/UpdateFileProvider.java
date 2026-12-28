package com.serchtube.remote;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;

import java.io.File;
import java.io.FileNotFoundException;
import java.io.IOException;

/**
 * Expone únicamente los APK descargados por el actualizador interno.
 * El instalador de Android recibe un content:// temporal con permiso de lectura,
 * nunca una ruta file:// (prohibida desde Android 7).
 */
public class UpdateFileProvider extends ContentProvider {
    static final String AUTHORITY = "com.serchtube.remote.updatefiles";
    static final String APK_MIME = "application/vnd.android.package-archive";

    private File updatesDir() {
        return new File(getContext().getFilesDir(), "updates");
    }

    private File resolve(Uri uri) throws FileNotFoundException {
        String name = uri.getLastPathSegment();
        if (name == null || name.length() == 0 || name.indexOf('/') >= 0 || name.indexOf('\\') >= 0
                || name.equals(".") || name.equals("..")) {
            throw new FileNotFoundException("Nombre de actualización no válido");
        }
        try {
            File root = updatesDir().getCanonicalFile();
            File file = new File(root, name).getCanonicalFile();
            if (!file.getPath().startsWith(root.getPath() + File.separator)) {
                throw new FileNotFoundException("Ruta de actualización no válida");
            }
            if (!file.isFile()) throw new FileNotFoundException("La actualización ya no existe");
            return file;
        } catch (IOException e) {
            throw new FileNotFoundException(e.getMessage());
        }
    }

    @Override
    public boolean onCreate() {
        return true;
    }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        if (!"r".equals(mode)) throw new FileNotFoundException("La actualización es de solo lectura");
        return ParcelFileDescriptor.open(resolve(uri), ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override
    public String getType(Uri uri) {
        return APK_MIME;
    }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection, String[] selectionArgs, String sortOrder) {
        return null;
    }

    @Override
    public Uri insert(Uri uri, ContentValues values) {
        throw new UnsupportedOperationException("Solo lectura");
    }

    @Override
    public int delete(Uri uri, String selection, String[] selectionArgs) {
        return 0;
    }

    @Override
    public int update(Uri uri, ContentValues values, String selection, String[] selectionArgs) {
        return 0;
    }
}
