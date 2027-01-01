package com.nara.openingreps;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Build;
import android.widget.RemoteViews;
import java.util.Calendar;
import java.util.Locale;

public class StreakWidgetProvider extends AppWidgetProvider {

    public static final String PREFS_NAME = "or_widget_prefs";
    public static final String KEY_STREAK = "streak_days";
    public static final String KEY_LOCKED_YMD = "locked_operational_ymd";
    public static final String KEY_PROFILE = "profile_name";
    public static final String ACTION_ALARM_FLIP = "com.nara.openingreps.ACTION_WIDGET_FLIP";
    public static final String EXTRA_LAUNCH_MODE = "launch_mode";
    public static final String MODE_FIVE_PIP_RUN = "five_pip_lock_in";

    private static final int FLAG_IMMUTABLE_COMPAT = 0x04000000;

    @Override
    public void onUpdate(Context context, AppWidgetManager mgr, int[] appWidgetIds) {
        renderAllWidgets(context);
        scheduleNextBoundaryAlarm(context);
    }

    @Override
    public void onEnabled(Context context) {
        renderAllWidgets(context);
        scheduleNextBoundaryAlarm(context);
    }

    @Override
    public void onDisabled(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am != null) {
            am.cancel(buildAlarmPendingIntent(context));
        }
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (intent == null || intent.getAction() == null) return;

        String action = intent.getAction();
        if (ACTION_ALARM_FLIP.equals(action)
                || Intent.ACTION_BOOT_COMPLETED.equals(action)
                || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)
                || Intent.ACTION_TIME_CHANGED.equals(action)
                || Intent.ACTION_TIMEZONE_CHANGED.equals(action)) {
            renderAllWidgets(context);
            scheduleNextBoundaryAlarm(context);
        }
    }

    static Calendar operationalDayCalendar(long epochMs) {
        Calendar cal = Calendar.getInstance();
        cal.setTimeInMillis(epochMs);
        if (cal.get(Calendar.HOUR_OF_DAY) < 4) {
            cal.add(Calendar.DAY_OF_MONTH, -1);
        }
        return cal;
    }

    static String formatYmdFromCalendar(Calendar cal) {
        int y = cal.get(Calendar.YEAR);
        int m = cal.get(Calendar.MONTH) + 1;
        int d = cal.get(Calendar.DAY_OF_MONTH);
        return String.format(Locale.US, "%04d-%02d-%02d", y, m, d);
    }

    public static String formatOperationalYmd(long epochMs) {
        return formatYmdFromCalendar(operationalDayCalendar(epochMs));
    }

    public static String formatPrevOperationalYmd(long epochMs) {
        Calendar cal = operationalDayCalendar(epochMs);
        cal.add(Calendar.DAY_OF_MONTH, -1);
        return formatYmdFromCalendar(cal);
    }

    public static int computeEffectiveStreak(int storedStreak, String lockedYmd, long nowMs) {
        if (lockedYmd == null || lockedYmd.isEmpty()) return 0;
        String todayYmd = formatOperationalYmd(nowMs);
        String yesterdayYmd = formatPrevOperationalYmd(nowMs);
        if (lockedYmd.equals(todayYmd) || lockedYmd.equals(yesterdayYmd)) {
            return storedStreak > 0 ? storedStreak : 0;
        }
        return 0;
    }

    public static boolean isInAmberDangerWindow(int hourOfDay) {
        return hourOfDay >= 18 || hourOfDay < 4;
    }

    static String sanitizeProfileName(String raw) {
        if (raw == null) return "";
        String t = raw.trim();
        if (t.length() > 16) {
            t = t.substring(0, 15).trim() + "\u2026";
        }
        return t;
    }

    static String formatWidgetSub(String baseSub, String profileName) {
        String base = baseSub != null ? baseSub : "";
        String prof = sanitizeProfileName(profileName);
        if (prof.isEmpty()) return base;
        return base + " \u00B7 " + prof;
    }

    public static void saveStreakAndRefresh(Context context, int streakDays, String lockedYmd) {
        saveStreakAndRefresh(context, streakDays, lockedYmd, "");
    }

    public static void saveStreakAndRefresh(Context context, int streakDays, String lockedYmd, String profileName) {
        if (context == null) return;
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit()
                .putInt(KEY_STREAK, streakDays > 0 ? streakDays : 0)
                .putString(KEY_LOCKED_YMD, lockedYmd != null ? lockedYmd : "")
                .putString(KEY_PROFILE, sanitizeProfileName(profileName))
                .apply();
        renderAllWidgets(context);
        scheduleNextBoundaryAlarm(context);
    }

    public static void renderAllWidgets(Context context) {
        if (context == null) return;
        AppWidgetManager mgr = AppWidgetManager.getInstance(context);
        if (mgr == null) return;
        ComponentName cn = new ComponentName(context, StreakWidgetProvider.class);
        int[] ids = mgr.getAppWidgetIds(cn);
        if (ids == null || ids.length == 0) return;

        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        int storedStreak = prefs.getInt(KEY_STREAK, 0);
        String lockedYmd = prefs.getString(KEY_LOCKED_YMD, "");
        String profileName = prefs.getString(KEY_PROFILE, "");

        long nowMs = System.currentTimeMillis();
        String todayOpYmd = formatOperationalYmd(nowMs);
        boolean lockedToday = todayOpYmd.equals(lockedYmd);
        int effectiveStreak = computeEffectiveStreak(storedStreak, lockedYmd, nowMs);
        Calendar nowCal = Calendar.getInstance();
        nowCal.setTimeInMillis(nowMs);
        boolean isAmberWindow = !lockedToday && isInAmberDangerWindow(nowCal.get(Calendar.HOUR_OF_DAY));

        Intent launchIntent = new Intent(context, MainActivity.class);
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        launchIntent.putExtra(EXTRA_LAUNCH_MODE, MODE_FIVE_PIP_RUN);

        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) {
            piFlags |= FLAG_IMMUTABLE_COMPAT;
        }
        PendingIntent launchPi = PendingIntent.getActivity(context, 101, launchIntent, piFlags);

        for (int i = 0; i < ids.length; i++) {
            int appWidgetId = ids[i];
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_streak_2x1);

            if (lockedToday) {
                views.setInt(R.id.widget_root, "setBackgroundResource", R.drawable.bg_widget_locked);
                views.setTextViewText(R.id.widget_title, "\u2713 " + effectiveStreak + "d Locked In");
                views.setTextColor(R.id.widget_title, Color.parseColor("#34D399"));
                views.setTextViewText(R.id.widget_sub, formatWidgetSub("Streak safe until 4 AM", profileName));
                views.setTextColor(R.id.widget_sub, Color.parseColor("#A7F3D0"));
                views.setTextViewText(R.id.widget_cta, "Bonus \u2192");
            } else if (isAmberWindow) {
                views.setInt(R.id.widget_root, "setBackgroundResource", R.drawable.bg_widget_amber);
                String headline = effectiveStreak > 0
                        ? ("\u26A0\uFE0F Save " + effectiveStreak + "d Streak!")
                        : "\u26A0\uFE0F Lock In Tonight";
                views.setTextViewText(R.id.widget_title, headline);
                views.setTextColor(R.id.widget_title, Color.parseColor("#FCD34D"));
                views.setTextViewText(R.id.widget_sub, formatWidgetSub("90s 5-Pip Rescue \u00B7 Resets 4 AM", profileName));
                views.setTextColor(R.id.widget_sub, Color.parseColor("#FDE68A"));
                views.setTextViewText(R.id.widget_cta, "Rescue \u2192");
            } else {
                views.setInt(R.id.widget_root, "setBackgroundResource", R.drawable.bg_widget_idle);
                views.setTextViewText(R.id.widget_title, "\uD83D\uDD25 " + effectiveStreak + "d Streak");
                views.setTextColor(R.id.widget_title, Color.parseColor("#FAFAFA"));
                views.setTextViewText(R.id.widget_sub, formatWidgetSub("90s Lock-In Ready", profileName));
                views.setTextColor(R.id.widget_sub, Color.parseColor("#A1A1AA"));
                views.setTextViewText(R.id.widget_cta, "Lock In \u2192");
            }

            views.setOnClickPendingIntent(R.id.widget_root, launchPi);
            mgr.updateAppWidget(appWidgetId, views);
        }
    }

    public static void scheduleNextBoundaryAlarm(Context context) {
        if (context == null) return;
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        AppWidgetManager mgr = AppWidgetManager.getInstance(context);
        if (mgr == null) return;
        int[] ids = mgr.getAppWidgetIds(new ComponentName(context, StreakWidgetProvider.class));
        if (ids == null || ids.length == 0) return;

        Calendar now = Calendar.getInstance();
        Calendar next4Am = (Calendar) now.clone();
        next4Am.set(Calendar.HOUR_OF_DAY, 4);
        next4Am.set(Calendar.MINUTE, 0);
        next4Am.set(Calendar.SECOND, 5);
        next4Am.set(Calendar.MILLISECOND, 0);
        if (!next4Am.after(now)) next4Am.add(Calendar.DAY_OF_MONTH, 1);

        Calendar next6Pm = (Calendar) now.clone();
        next6Pm.set(Calendar.HOUR_OF_DAY, 18);
        next6Pm.set(Calendar.MINUTE, 0);
        next6Pm.set(Calendar.SECOND, 5);
        next6Pm.set(Calendar.MILLISECOND, 0);
        if (!next6Pm.after(now)) next6Pm.add(Calendar.DAY_OF_MONTH, 1);

        long triggerAtMs = Math.min(next4Am.getTimeInMillis(), next6Pm.getTimeInMillis());
        PendingIntent pi = buildAlarmPendingIntent(context);

        try {
            if (Build.VERSION.SDK_INT >= 23) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
            } else {
                am.set(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
            }
        } catch (SecurityException ignored) {
        }
    }

    private static PendingIntent buildAlarmPendingIntent(Context context) {
        Intent intent = new Intent(context, StreakWidgetProvider.class);
        intent.setAction(ACTION_ALARM_FLIP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) {
            flags |= FLAG_IMMUTABLE_COMPAT;
        }
        return PendingIntent.getBroadcast(context, 202, intent, flags);
    }
}
