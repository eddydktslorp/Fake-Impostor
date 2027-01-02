package com.eddydktslorp.fakeimpostor;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

public class AutoStartReceiver extends BroadcastReceiver {

    public static final String PREFS = "fake_impostor_prefs";
    public static final String KEY = "auto_start_enabled";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (!Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) return;
        SharedPreferences preferences = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        if (!preferences.getBoolean(KEY, false)) return;
        Intent launch = new Intent(context, MainActivity.class);
        launch.addFlags(
            Intent.FLAG_ACTIVITY_NEW_TASK |
            Intent.FLAG_ACTIVITY_CLEAR_TOP |
            Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED
        );
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            launch.addFlags(Intent.FLAG_ACTIVITY_MULTIPLE_TASK);
        }
        try {
            context.startActivity(launch);
        } catch (RuntimeException ignored) {
            // Android 10+ y algunos fabricantes bloquean abrir actividades desde el arranque.
        }
    }
}
