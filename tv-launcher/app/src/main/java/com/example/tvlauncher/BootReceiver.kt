package com.example.tvlauncher

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** بعد ما الشاشة تتشغل تاني، بنعيد ضبط الأذان القادم. */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED) {
            AdhanScheduler.scheduleNext(context)
        }
    }
}
