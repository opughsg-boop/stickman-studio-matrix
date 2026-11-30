package com.example.tvlauncher

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import com.batoulapps.adhan.CalculationMethod
import com.batoulapps.adhan.Coordinates
import com.batoulapps.adhan.PrayerTimes
import com.batoulapps.adhan.data.DateComponents
import java.util.Calendar
import java.util.Date
import java.util.Locale
import java.util.TimeZone

/** مواقيت الصلاة في القاهرة بطريقة الهيئة المصرية العامة للمساحة. */
object Prayers {
    val ZONE: TimeZone = TimeZone.getTimeZone("Africa/Cairo")
    private val COORDS = Coordinates(30.0444, 31.2357)
    private val PARAMS = CalculationMethod.EGYPTIAN.parameters

    /** الصلوات اللي بيتعمل لها أذان (الشروق مش أذان). */
    val ADHAN_PRAYERS = listOf(
        "الفجر" to 0,
        "الظهر" to 1,
        "العصر" to 2,
        "المغرب" to 3,
        "العشاء" to 4
    )

    fun timesFor(dayOffset: Int): List<Pair<String, Date>> {
        val cal = Calendar.getInstance(ZONE)
        cal.add(Calendar.DATE, dayOffset)
        val dc = DateComponents(cal.get(Calendar.YEAR), cal.get(Calendar.MONTH) + 1, cal.get(Calendar.DAY_OF_MONTH))
        val t = PrayerTimes(COORDS, dc, PARAMS)
        return listOf(
            "الفجر" to t.fajr,
            "الشروق" to t.sunrise,
            "الظهر" to t.dhuhr,
            "العصر" to t.asr,
            "المغرب" to t.maghrib,
            "العشاء" to t.isha
        )
    }

    fun format(d: Date): String {
        val f = java.text.SimpleDateFormat("HH:mm", Locale.ENGLISH)
        f.timeZone = ZONE
        return f.format(d)
    }
}

/** يحدد أقرب أذان جاي ويضبط منبه واحد بس. */
object AdhanScheduler {
    fun scheduleNext(ctx: Context) {
        val now = Date()
        var best: Triple<Date, Int, String>? = null
        for (day in 0..1) {
            for ((name, idx) in Prayers.ADHAN_PRAYERS) {
                val at = Prayers.timesFor(day).first { it.first == name }.second
                if (at.after(now) && (best == null || at.before(best.first))) {
                    best = Triple(at, idx, name)
                }
            }
        }
        val b = best ?: return
        val intent = Intent(ctx, AdhanReceiver::class.java)
            .putExtra("prayer", b.third)
        val pi = PendingIntent.getBroadcast(
            ctx, 1, intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val exact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms()
        if (exact) {
            am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, b.first.time, pi)
        } else {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, b.first.time, pi)
        }
    }
}
