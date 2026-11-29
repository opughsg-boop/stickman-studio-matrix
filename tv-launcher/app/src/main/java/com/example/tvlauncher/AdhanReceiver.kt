package com.example.tvlauncher

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.widget.Toast

/**
 * بيشغّل الأذان في وقته، وبعدين بيفصل المشغل نفسه (release) ومفيش أي خدمة بتفضل شغالة.
 */
class AdhanReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        val prayer = intent.getStringExtra("prayer") ?: "الصلاة"
        playAdhan(context, prayer)
        AdhanScheduler.scheduleNext(context)
    }

    companion object {
        /** بيتنادي من الواجهة كمان عشان نتأكد إن الصوت شغال. */
        fun playAdhan(context: Context, prayer: String) {
            Toast.makeText(context, "حان الآن موعد أذان $prayer", Toast.LENGTH_LONG).show()
            try {
                val mp = MediaPlayer.create(
                    context,
                    R.raw.adhan,
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_ALARM)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                        .build(),
                    0
                ) ?: return
                mp.setOnCompletionListener { it.release() }
                mp.start()
            } catch (e: Exception) {
                // لو الملف مش موجود أو الصوت اتقفل، منوقفش التطبيق
            }
        }
    }
}
