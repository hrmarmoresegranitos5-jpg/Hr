package com.hrmarmores.helena;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;

/** Entrega o APK baixado ao instalador do Android (sem precisar de bibliotecas extras). */
public class ApkProvider extends ContentProvider {

    static final String ARQUIVO = "HelenaConnect.apk";

    static Uri uri(Context c) {
        return Uri.parse("content://" + c.getPackageName() + ".apk/" + ARQUIVO);
    }

    private File arquivo() {
        return new File(new File(getContext().getCacheDir(), "atualizacao"), ARQUIVO);
    }

    @Override public boolean onCreate() { return true; }

    @Override
    public String getType(Uri uri) { return "application/vnd.android.package-archive"; }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        if (!ARQUIVO.equals(uri.getLastPathSegment())) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(arquivo(), ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override
    public Cursor query(Uri uri, String[] proj, String sel, String[] args, String ordem) {
        MatrixCursor c = new MatrixCursor(new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
        File f = arquivo();
        c.addRow(new Object[]{ARQUIVO, f.length()});
        return c;
    }

    @Override public Uri insert(Uri uri, ContentValues v) { return null; }
    @Override public int delete(Uri uri, String s, String[] a) { return 0; }
    @Override public int update(Uri uri, ContentValues v, String s, String[] a) { return 0; }
}
