package com.hrmarmores.helena;

import android.Manifest;
import android.bluetooth.BluetoothA2dp;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothHeadset;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothProfile;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;

import java.util.ArrayList;
import java.util.List;

/**
 * Estado REAL do Bluetooth, lido do Android (nada inventado):
 * relógio ligado como "chamadas" (HFP — é por ele que a Helena usa o microfone e o alto-falante),
 * relógio ligado como "áudio de mídia" (A2DP — é o que leva música e vídeo para o relógio),
 * e bateria, só quando o próprio relógio informa ao celular.
 */
final class BluetoothEstado {

    static final String ACAO_BATERIA = "android.bluetooth.device.action.BATTERY_LEVEL_CHANGED";
    static final String EXTRA_BATERIA = "android.bluetooth.device.extra.BATTERY_LEVEL";

    static final class Foto {
        boolean bluetoothLigado, permissao;
        List<String> chamadas = new ArrayList<>();   // HFP conectados
        List<String> midia = new ArrayList<>();      // A2DP conectados
        int bateria = -1;                            // % ou -1 (o relógio não informa)
        String relogio() { return chamadas.isEmpty() ? null : chamadas.get(0); }
        boolean midiaNoRelogio() { for (String m : midia) if (chamadas.contains(m)) return true; return false; }
    }

    interface Mudou { void foto(Foto f); }

    private final Context c;
    private final Handler h = new Handler(Looper.getMainLooper());
    private BluetoothHeadset hfp;
    private BluetoothA2dp a2dp;
    private Mudou ouvinte;
    private boolean registrado;

    BluetoothEstado(Context c) { this.c = c.getApplicationContext(); }

    private BluetoothAdapter adaptador() {
        BluetoothManager bm = c.getSystemService(BluetoothManager.class);
        return bm == null ? null : bm.getAdapter();
    }

    private boolean permissao() {
        return Build.VERSION.SDK_INT < 31 || c.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) == PackageManager.PERMISSION_GRANTED;
    }

    /** Começa a acompanhar: avisa agora e sempre que o relógio conectar, desconectar ou mandar bateria. */
    void acompanhar(Mudou m) {
        ouvinte = m;
        BluetoothAdapter ad = adaptador();
        if (ad != null && permissao()) {
            if (hfp == null) ad.getProfileProxy(c, new BluetoothProfile.ServiceListener() {
                @Override public void onServiceConnected(int p, BluetoothProfile x) { hfp = (BluetoothHeadset) x; avisar(); }
                @Override public void onServiceDisconnected(int p) { hfp = null; avisar(); }
            }, BluetoothProfile.HEADSET);
            if (a2dp == null) ad.getProfileProxy(c, new BluetoothProfile.ServiceListener() {
                @Override public void onServiceConnected(int p, BluetoothProfile x) { a2dp = (BluetoothA2dp) x; avisar(); }
                @Override public void onServiceDisconnected(int p) { a2dp = null; avisar(); }
            }, BluetoothProfile.A2DP);
        }
        if (!registrado) {
            IntentFilter f = new IntentFilter();
            f.addAction(BluetoothAdapter.ACTION_STATE_CHANGED);
            f.addAction(BluetoothHeadset.ACTION_CONNECTION_STATE_CHANGED);
            f.addAction(BluetoothA2dp.ACTION_CONNECTION_STATE_CHANGED);
            f.addAction(ACAO_BATERIA);
            if (Build.VERSION.SDK_INT >= 33) c.registerReceiver(rx, f, Context.RECEIVER_EXPORTED);
            else c.registerReceiver(rx, f);
            registrado = true;
        }
        avisar();
    }

    void parar() {
        ouvinte = null;
        if (registrado) { try { c.unregisterReceiver(rx); } catch (RuntimeException ignored) {} registrado = false; }
        BluetoothAdapter ad = adaptador();
        if (ad != null) {
            if (hfp != null) ad.closeProfileProxy(BluetoothProfile.HEADSET, hfp);
            if (a2dp != null) ad.closeProfileProxy(BluetoothProfile.A2DP, a2dp);
        }
        hfp = null;
        a2dp = null;
    }

    private final BroadcastReceiver rx = new BroadcastReceiver() {
        @Override public void onReceive(Context x, Intent i) {
            if (ACAO_BATERIA.equals(i.getAction())) {
                int b = i.getIntExtra(EXTRA_BATERIA, -1);
                if (b >= 0) c.getSharedPreferences("bt", Context.MODE_PRIVATE).edit()
                        .putInt("bateria", b).putLong("bateriaQuando", System.currentTimeMillis()).apply();
            }
            if (BluetoothHeadset.ACTION_CONNECTION_STATE_CHANGED.equals(i.getAction())) {
                int st = i.getIntExtra(BluetoothProfile.EXTRA_STATE, -1);
                if (st == BluetoothProfile.STATE_CONNECTED) Registro.add(c, "⌚ Relógio conectou");
                else if (st == BluetoothProfile.STATE_DISCONNECTED) Registro.add(c, "⌚ Relógio desconectou");
            }
            h.postDelayed(BluetoothEstado.this::avisar, 300);
        }
    };

    private void avisar() {
        Mudou m = ouvinte;
        if (m == null) return;
        Foto f = foto();
        h.post(() -> m.foto(f));
    }

    /** Lê agora o que o Android sabe. */
    Foto foto() {
        Foto f = new Foto();
        BluetoothAdapter ad = adaptador();
        f.bluetoothLigado = ad != null && ad.isEnabled();
        f.permissao = permissao();
        if (!f.bluetoothLigado || !f.permissao) return f;
        try {
            if (hfp != null) for (BluetoothDevice d : hfp.getConnectedDevices()) {
                f.chamadas.add(nome(d));
                int b = bateriaDe(d);
                if (b >= 0) f.bateria = b;
            }
            if (a2dp != null) for (BluetoothDevice d : a2dp.getConnectedDevices()) f.midia.add(nome(d));
        } catch (SecurityException ignored) {}
        if (f.bateria < 0 && !f.chamadas.isEmpty()) {
            android.content.SharedPreferences p = c.getSharedPreferences("bt", Context.MODE_PRIVATE);
            if (System.currentTimeMillis() - p.getLong("bateriaQuando", 0) < 3 * 3600_000L) f.bateria = p.getInt("bateria", -1);
        }
        return f;
    }

    private static String nome(BluetoothDevice d) {
        try { String n = d.getName(); return n == null ? d.getAddress() : n; }
        catch (SecurityException e) { return "relógio"; }
    }

    /** Bateria informada pelo relógio ao celular (função interna do Android; se o sistema não deixar ler, devolve -1). */
    private static int bateriaDe(BluetoothDevice d) {
        try {
            Object v = BluetoothDevice.class.getMethod("getBatteryLevel").invoke(d);
            return v instanceof Integer ? (Integer) v : -1;
        } catch (Throwable t) { return -1; }
    }
}
