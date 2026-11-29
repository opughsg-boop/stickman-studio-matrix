package com.example.tvlauncher

import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import java.util.Date

/**
 * واجهة هادية: مواقيت الصلاة في القاهرة وأقرب صلاة.
 * مفيش صور ولا فيديو، عشان الشاشة تفضل سريعة.
 * التحديث بيحصل بس وإحنا فاتحين الشاشة، وبيقف أول ما نخرج.
 */
class MainActivity : AppCompatActivity() {

    private val handler = Handler(Looper.getMainLooper())
    private lateinit var nextLabel: TextView
    private lateinit var rowsBox: LinearLayout

    private val tick = object : Runnable {
        override fun run() {
            render()
            handler.postDelayed(this, 60_000L)
        }
    }

    private val gold = Color.parseColor("#E8C547")
    private val green = Color.parseColor("#0B3D2E")

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(buildUi())
        AdhanScheduler.scheduleNext(this)
    }

    override fun onResume() {
        super.onResume()
        handler.post(tick)
    }

    override fun onPause() {
        // نوقف التحديث أول ما الشاشة تتقفل، عشان ما يفضلش شغال
        handler.removeCallbacks(tick)
        super.onPause()
    }

    private fun buildUi(): View {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            setBackgroundColor(green)
            setPadding(64, 40, 64, 40)
        }

        root.addView(text("مواقيت الصلاة - القاهرة", 36f, gold, bold = true).apply {
            setPadding(0, 0, 0, 16)
        })
        root.addView(text("بسم الله الرحمن الرحيم", 22f, Color.WHITE).apply {
            setPadding(0, 0, 0, 32)
        })

        nextLabel = text("", 30f, Color.WHITE, bold = true).apply {
            background = roundBox("#14563F")
            setPadding(48, 24, 48, 24)
        }
        root.addView(nextLabel)

        rowsBox = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(0, 32, 0, 32)
        }
        root.addView(rowsBox)

        root.addView(Button(this).apply {
            text = "تجربة صوت الأذان"
            textSize = 20f
            isFocusable = true
            setOnClickListener { AdhanReceiver.playAdhan(this@MainActivity, "تجربة") }
        })

        return root
    }

    private fun render() {
        val now = Date()
        val today = Prayers.timesFor(0)
        val tomorrow = Prayers.timesFor(1)

        // أقرب صلاة جاية (من الصلوات اللي ليها أذان)
        val nextPrayer = (today + tomorrow)
            .filter { p -> Prayers.ADHAN_PRAYERS.any { it.first == p.first } && p.second.after(now) }
            .firstOrNull()
        nextLabel.text = if (nextPrayer != null) {
            "الصلاة الجاية: ${nextPrayer.first}  ${Prayers.format(nextPrayer.second)}"
        } else {
            "لا توجد صلاة قادمة"
        }

        rowsBox.removeAllViews()
        for ((name, at) in today) {
            val isNext = nextPrayer != null && nextPrayer.first == name && nextPrayer.second == at
            rowsBox.addView(row(name, Prayers.format(at), isNext))
        }
    }

    private fun row(name: String, time: String, highlight: Boolean): LinearLayout {
        return LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            background = roundBox(if (highlight) "#B8962E" else "#0F4A37")
            setPadding(40, 14, 40, 14)
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { setMargins(0, 6, 0, 6) }
            addView(text(name, 26f, Color.WHITE, bold = highlight).apply {
                layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
            })
            addView(text(time, 26f, gold, bold = true))
        }
    }

    private fun roundBox(hex: String) = GradientDrawable().apply {
        shape = GradientDrawable.RECTANGLE
        cornerRadius = 24f
        setColor(Color.parseColor(hex))
    }

    private fun text(s: String, size: Float, color: Int, bold: Boolean = false) = TextView(this).apply {
        text = s
        textSize = size
        setTextColor(color)
        gravity = Gravity.CENTER
        if (bold) typeface = Typeface.DEFAULT_BOLD
    }
}
