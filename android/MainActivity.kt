package com.example.lobo

import android.annotation.SuppressLint
import android.graphics.Color
import android.os.Bundle
import android.text.InputType
import android.view.Gravity
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.*
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

// >>> COLE AQUI o endereço do seu servidor online (o que o Render te der), ex.: "https://lobo-guara.onrender.com"
const val SERVER_URL = "COLE-AQUI-O-ENDERECO"

class MainActivity : AppCompatActivity() {
    private lateinit var root: FrameLayout
    private var web: WebView? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        WindowInsetsControllerCompat(window, window.decorView).apply {
            hide(WindowInsetsCompat.Type.systemBars())
            systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        }
        root = FrameLayout(this).apply { setBackgroundColor(Color.parseColor("#2D4A3A")) }
        setContentView(root)
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() { finish() }
        })
        if (SERVER_URL.startsWith("http")) openGame(SERVER_URL) else showAddress()
    }

    private fun showAddress() {
        web?.destroy(); web = null
        root.removeAllViews()
        val prefs = getSharedPreferences("lobo", MODE_PRIVATE)
        val col = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setPadding(48, 24, 48, 24)
        }
        col.addView(TextView(this).apply {
            text = "🦊 Lobo-guará no Cerrado"; textSize = 26f; setTextColor(Color.parseColor("#FFD7A8")); gravity = Gravity.CENTER
        })
        col.addView(TextView(this).apply {
            text = "Não consegui abrir o servidor do jogo.\nConfira a internet ou digite o endereço do servidor:"
            textSize = 14f; setTextColor(Color.WHITE); gravity = Gravity.CENTER; setPadding(0, 12, 0, 12)
        })
        val et = EditText(this).apply {
            setText(prefs.getString("addr", "")); hint = "192.168.0.15:3000"
            inputType = InputType.TYPE_TEXT_VARIATION_URI; setSingleLine(true)
            setTextColor(Color.WHITE); setHintTextColor(Color.LTGRAY); gravity = Gravity.CENTER
        }
        col.addView(et, LinearLayout.LayoutParams(700, ViewGroup.LayoutParams.WRAP_CONTENT))
        col.addView(Button(this).apply {
            text = "Jogar ▶"
            setOnClickListener {
                val a = et.text.toString().trim()
                if (a.isEmpty()) { Toast.makeText(context, "Digite o endereço do servidor", Toast.LENGTH_SHORT).show(); return@setOnClickListener }
                prefs.edit().putString("addr", a).apply()
                var url = if (a.startsWith("http")) a else "http://$a"
                if (!a.startsWith("http") && !a.contains(":")) url += ":3000"
                openGame(url)
            }
        })
        root.addView(ScrollView(this).apply { isFillViewport = true; addView(col, ViewGroup.LayoutParams(-1, -1)) })
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun openGame(url: String) {
        root.removeAllViews()
        val w = WebView(this)
        w.settings.javaScriptEnabled = true
        w.settings.domStorageEnabled = true
        w.settings.mediaPlaybackRequiresUserGesture = false
        w.setBackgroundColor(Color.parseColor("#2D4A3A"))
        w.webViewClient = object : WebViewClient() {
            override fun onReceivedError(v: WebView, r: WebResourceRequest, e: WebResourceError) {
                if (r.isForMainFrame) {
                    Toast.makeText(this@MainActivity, "Sem conexão com o servidor. Se acabou de abrir, aguarde 1 minuto e tente de novo.", Toast.LENGTH_LONG).show()
                    showAddress()
                }
            }
        }
        root.addView(w, ViewGroup.LayoutParams(-1, -1))
        web = w
        w.loadUrl(url)
    }

    override fun onPause() { super.onPause(); web?.onPause() }
    override fun onResume() { super.onResume(); web?.onResume() }
}
