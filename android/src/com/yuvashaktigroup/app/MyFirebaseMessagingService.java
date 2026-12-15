package com.yuvashaktigroup.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

public class MyFirebaseMessagingService extends FirebaseMessagingService {

    public static final String CHANNEL_ID = "yuva_shakti_alerts";

    @Override
    public void onNewToken(String token) {
        super.onNewToken(token);
        if (token != null && !token.trim().isEmpty()) {
            SharedPreferences prefs = getSharedPreferences("fcm_prefs", Context.MODE_PRIVATE);
            prefs.edit().putString("fcm_token", token.trim()).apply();
        }
    }

    @Override
    public void onMessageReceived(RemoteMessage remoteMessage) {
        super.onMessageReceived(remoteMessage);

        String title = "युवा शक्ति ग्रुप";
        String body = "नया अपडेट देखें";

        if (remoteMessage.getNotification() != null) {
            if (remoteMessage.getNotification().getTitle() != null) {
                title = remoteMessage.getNotification().getTitle();
            }
            if (remoteMessage.getNotification().getBody() != null) {
                body = remoteMessage.getNotification().getBody();
            }
        } else if (remoteMessage.getData() != null && !remoteMessage.getData().isEmpty()) {
            if (remoteMessage.getData().containsKey("title")) {
                title = remoteMessage.getData().get("title");
            }
            if (remoteMessage.getData().containsKey("body")) {
                body = remoteMessage.getData().get("body");
            }
        }

        String screen = remoteMessage.getData() != null ? remoteMessage.getData().get("screen") : "";
        String type = remoteMessage.getData() != null ? remoteMessage.getData().get("type") : "";
        showFcmNotification(title, body, screen, type);
    }

    private void showFcmNotification(String title, String body, String screen, String type) {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                CHANNEL_ID,
                "Yuva Shakti Alerts",
                NotificationManager.IMPORTANCE_HIGH
            );
            ch.setDescription("Daily Suvichar, Birthdays & Group Notifications");
            nm.createNotificationChannel(ch);
        }

        Intent intent = new Intent(this, MainActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (screen != null && !screen.isEmpty()) intent.putExtra("screen", screen);
        if (type != null && !type.isEmpty()) intent.putExtra("type", type);
        int flags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
            ? PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            : PendingIntent.FLAG_UPDATE_CURRENT;
        PendingIntent pi = PendingIntent.getActivity(this, 0, intent, flags);

        android.app.Notification.Builder builder;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            builder = new android.app.Notification.Builder(this, CHANNEL_ID);
        } else {
            builder = new android.app.Notification.Builder(this);
        }

        builder.setSmallIcon(android.R.drawable.ic_dialog_info)
               .setContentTitle(title)
               .setContentText(body)
               .setStyle(new android.app.Notification.BigTextStyle().bigText(body))
               .setAutoCancel(true)
               .setContentIntent(pi);

        nm.notify((int) (System.currentTimeMillis() & 0xfffffff), builder.build());
    }
}
