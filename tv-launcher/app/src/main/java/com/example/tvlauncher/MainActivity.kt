package com.example.tvlauncher

import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity

/**
 * شاشة رئيسية خفيفة: أزرار كبيرة لكل تطبيق.
 * لإضافة أو تغيير تطبيق عدّل قائمة APPS بس.
 */
class MainActivity : AppCompatActivity() {

    private data class AppItem(val label: String, val packageName: String, val color: Int)

    // ملاحظة: أسماء الحزم دي لازم نتأكد منها على الشاشة نفسها قبل التسليم.
    private val apps = listOf(
        AppItem("يوتيوب", "com.google.android.youtube.tv", Color.parseColor("#C4302B")),
        AppItem("Netflix", "com.netflix.ninja", Color.parseColor("#B20710")),
        AppItem("Prime Video", "com.amazon.amazonvideo.livingroom", Color.parseColor("#1A98FF")),
        AppItem("MBC", "com.mbc.mbcapp", Color.parseColor("#0F7F7A")),
        AppItem("التلفزيون", "com.xiaomi.tv.live", Color.parseColor("#2F6BFF")),
        AppItem("الإعدادات", "com.android.tv.settings", Color.parseColor("#4A4A4A"))
    )

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(buildUi())
    }

    private fun buildUi(): View {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.parseColor("#0B0F1A"))
            setPadding(64, 48, 64, 48)
        }

        val title = TextView(this).apply {
            text = "شاشتي"
            textSize = 40f
            setTextColor(Color.WHITE)
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
            setPadding(0, 0, 0, 40)
        }
        root.addView(title)

        val rows = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
        }
        apps.forEach { app -> rows.addView(makeTile(app)) }
        root.addView(rows)

        return root
    }

    private fun makeTile(app: AppItem): TextView {
        val bg = GradientDrawable().apply {
            shape = GradientDrawable.RECTANGLE
            cornerRadius = 32f
            setColor(app.color)
        }
        return TextView(this).apply {
            text = app.label
            textSize = 26f
            setTextColor(Color.WHITE)
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
            background = bg
            isFocusable = true
            isFocusableInTouchMode = false
            layoutParams = LinearLayout.LayoutParams(260, 200).apply {
                setMargins(16, 0, 16, 0)
            }
            // تكبير بسيط لما الزرار يتحدد بالريموت، عشان تعرف فين انت
            setOnFocusChangeListener { v, hasFocus ->
                v.animate().scaleX(if (hasFocus) 1.08f else 1f)
                    .scaleY(if (hasFocus) 1.08f else 1f)
                    .setDuration(120).start()
            }
            setOnClickListener { openApp(app) }
        }
    }

    private fun openApp(app: AppItem) {
        val intent = packageManager.getLeanbackLaunchIntentForPackage(app.packageName)
            ?: packageManager.getLaunchIntentForPackage(app.packageName)
        if (intent != null) {
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            startActivity(intent)
        } else {
            Toast.makeText(this, "التطبيق ده مش متثبت: ${app.label}", Toast.LENGTH_LONG).show()
        }
    }
}
