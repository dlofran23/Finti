package co.fintelligente.app;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.util.ArrayList;

/**
 * Cuéntame un gasto con la voz, desde el botón Finti de la barra de notificaciones o el micrófono de la página.
 * Desde el 28 de noviembre de 2026 (decisión del dueño, porque dentro del teléfono entendía mal) usa primero el
 * reconocimiento de voz del teléfono con internet (el de Google), que es más preciso; si no hay internet, el que funciona
 * dentro del teléfono (Android 12 o más). Con "Mi voz solo en el teléfono" (extra "local") usa solo el de adentro.
 * Finti no guarda el audio. Lo que se entiende pasa a la página como texto, y ahí se interpreta y se confirma.
 * Si no hay ninguno, abre la charla para escribir.
 */
public class VozActivity extends Activity {
    private static final int PEDIR_MIC = 21, PEDIR_DIALOGO = 22;
    private static final int TINTA = Color.parseColor("#14121F"), GRIS = Color.parseColor("#5B576B"), VIOLETA = Color.parseColor("#2E5BFF");

    /** Lo que se le puede decir: gastos, ingresos, deudas con amigos y preguntas (estas van a Pregúntale). */
    private static final String[] EJEMPLOS = {
        "Por ejemplo: $ 18.000 en almuerzo",
        "Por ejemplo: Le presté $ 50.000 a Juan",
        "Por ejemplo, Caro ya me pagó",
        "Por ejemplo: ¿Cuánto puedo gastar hoy?",
        "Por ejemplo: Me pagaron la quincena",
        "Por ejemplo: ¿Quién me debe plata?"
    };

    private SpeechRecognizer rec;
    private TextView titulo, dicho;
    private View mic;
    private boolean conIdiomaGeneral = false, termino = false, enLinea = false, soloLocal = false;
    private TextView nota;
    /** Cuándo empezó a escuchar y cuántas veces se reintentó porque el reconocedor se cerró solo (30-nov-2026). */
    private long inicio = 0;
    private int reintentos = 0;

    @Override
    protected void onCreate(Bundle s) {
        super.onCreate(s);
        soloLocal = getIntent() != null && getIntent().getBooleanExtra("local", false);
        enLinea = !soloLocal && SpeechRecognizer.isRecognitionAvailable(this);
        if (!enLinea && !adentroPosible()) { pintar(); dialogoDelSistema(); return; }
        pintar();
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) escuchar();
        else requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, PEDIR_MIC);
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] p, int[] r) {
        super.onRequestPermissionsResult(req, p, r);
        if (req != PEDIR_MIC) return;
        if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) escuchar(); else abrirCharla(null);
    }

    /** Respuesta del cuadro de voz del sistema (el de Google), que se usa cuando el reconocedor de aquí no funciona. */
    @Override
    protected void onActivityResult(int req, int res, Intent datos) {
        super.onActivityResult(req, res, datos);
        if (req != PEDIR_DIALOGO) return;
        ArrayList<String> l = res == RESULT_OK && datos != null ? datos.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS) : null;
        if (l != null && !l.isEmpty() && l.get(0) != null && !l.get(0).trim().isEmpty()) abrirCharla(l.get(0).trim());
        else if (res == RESULT_CANCELED) cancelar();
        else noEscuche(-1);
    }

    @Override
    protected void onDestroy() {
        if (rec != null) { try { rec.destroy(); } catch (Exception ignorada) { } rec = null; }
        super.onDestroy();
    }

    // ---------- Pantalla: una tarjeta abajo, como la charla de la página ----------
    private void pintar() {
        FrameLayout fondo = new FrameLayout(this);
        fondo.setBackgroundColor(Color.parseColor("#66000000"));
        fondo.setOnClickListener(v -> cancelar());

        LinearLayout tarjeta = new LinearLayout(this);
        tarjeta.setOrientation(LinearLayout.VERTICAL);
        tarjeta.setGravity(Gravity.CENTER_HORIZONTAL);
        tarjeta.setPadding(dp(24), dp(24), dp(24), dp(28));
        GradientDrawable g = new GradientDrawable();
        g.setColor(Color.WHITE);
        g.setCornerRadii(new float[]{dp(28), dp(28), dp(28), dp(28), 0, 0, 0, 0});
        tarjeta.setBackground(g);
        tarjeta.setClickable(true);

        titulo = texto("Cuéntale a Finti", 22, TINTA, true);
        tarjeta.addView(titulo);
        tarjeta.addView(texto(EJEMPLOS[(int) (System.currentTimeMillis() / 1000 % EJEMPLOS.length)], 15, GRIS, false));

        mic = new View(this);
        GradientDrawable c = new GradientDrawable();
        c.setShape(GradientDrawable.OVAL);
        c.setColor(VIOLETA);
        mic.setBackground(c);
        mic.setContentDescription("Escuchando");
        LinearLayout.LayoutParams lm = new LinearLayout.LayoutParams(dp(76), dp(76));
        lm.topMargin = dp(22); lm.bottomMargin = dp(16);
        tarjeta.addView(mic, lm);
        mic.animate().scaleX(1.12f).scaleY(1.12f).setDuration(650).withEndAction(this::latir).start();

        dicho = texto("", 17, TINTA, false);
        tarjeta.addView(dicho);
        nota = texto("", 13, GRIS, false);
        notaPrivacidad();
        tarjeta.addView(nota);

        LinearLayout fila = new LinearLayout(this);
        fila.setGravity(Gravity.CENTER);
        fila.addView(boton("Escribirlo", v -> abrirCharla(null)));
        fila.addView(boton("Cancelar", v -> cancelar()));
        LinearLayout.LayoutParams lf = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        lf.topMargin = dp(16);
        tarjeta.addView(fila, lf);

        FrameLayout.LayoutParams lt = new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM);
        fondo.addView(tarjeta, lt);
        setContentView(fondo);
    }

    private void latir() {
        if (mic == null || termino) return;
        float a = mic.getScaleX() > 1.05f ? 1f : 1.12f;
        mic.animate().scaleX(a).scaleY(a).setDuration(650).withEndAction(this::latir).start();
    }

    private boolean adentroPosible() { return Build.VERSION.SDK_INT >= 31 && SpeechRecognizer.isOnDeviceRecognitionAvailable(this); }

    private void notaPrivacidad() {
        if (nota != null) nota.setText(enLinea ? "El reconocimiento de voz de tu teléfono convierte tu voz en texto. Finti no guarda el audio." : "Tu voz se entiende aquí en el teléfono y no se guarda.");
    }

    // ---------- Reconocimiento de voz ----------
    private Intent pedido() {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, conIdiomaGeneral ? "es" : "es-CO");
        i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        i.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, !enLinea);
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
        // Sin EXTRA_SPEECH_INPUT_*_SILENCE_LENGTH_MILLIS (30-nov-2026): en algunos teléfonos hacían que el reconocedor
        // terminara apenas empezaba (el micrófono "se abría y se cerraba al mismo tiempo").
        return i;
    }

    private void escuchar() {
        if (!enLinea && !adentroPosible()) { dialogoDelSistema(); return; }
        try {
            if (rec == null) {
                rec = enLinea ? SpeechRecognizer.createSpeechRecognizer(this) : SpeechRecognizer.createOnDeviceSpeechRecognizer(this);
                rec.setRecognitionListener(new Oyente());
            }
            titulo.setText("Te escucho…");
            inicio = System.currentTimeMillis();
            rec.startListening(pedido());
        } catch (Exception e) {
            dialogoDelSistema();
        }
    }

    private class Oyente implements RecognitionListener {
        @Override public void onReadyForSpeech(Bundle b) { }
        @Override public void onBeginningOfSpeech() { }
        @Override public void onRmsChanged(float v) { }
        @Override public void onBufferReceived(byte[] b) { }
        @Override public void onEndOfSpeech() { titulo.setText("Un momento…"); }
        @Override public void onEvent(int t, Bundle b) { }

        @Override public void onPartialResults(Bundle b) {
            String t = primero(b);
            if (t != null && !t.isEmpty()) dicho.setText(t);
        }

        @Override public void onResults(Bundle b) {
            String t = primero(b);
            if (t == null || t.trim().isEmpty()) { noEscuche(0); return; }
            abrirCharla(t.trim());
        }

        @Override public void onError(int e) {
            if (termino) return;
            // Se cerró solo apenas empezó: se vuelve a abrir (con un reconocedor nuevo) hasta dos veces; si sigue, se
            // usa el cuadro de voz del sistema, que es el más estable.
            boolean rapido = System.currentTimeMillis() - inicio < 2500;
            if (rapido && (e == SpeechRecognizer.ERROR_CLIENT || e == SpeechRecognizer.ERROR_NO_MATCH || e == SpeechRecognizer.ERROR_SPEECH_TIMEOUT
                    || e == SpeechRecognizer.ERROR_RECOGNIZER_BUSY || e == 11)) {
                if (reintentos < 2) { reintentos++; reiniciar(); return; }
                dialogoDelSistema(); return;
            }
            // Sin internet (o el servicio no responde): se pasa al reconocimiento dentro del teléfono, si lo hay
            if (enLinea && (e == SpeechRecognizer.ERROR_NETWORK || e == SpeechRecognizer.ERROR_NETWORK_TIMEOUT || e == SpeechRecognizer.ERROR_SERVER || e == 11) && adentroPosible()) {
                enLinea = false; conIdiomaGeneral = false;
                try { rec.destroy(); } catch (Exception ignorada) { }
                rec = null; notaPrivacidad(); escuchar(); return;
            }
            // 12 = idioma no soportado, 13 = idioma sin descargar (Android 12+)
            if ((e == 12 || e == 13) && !conIdiomaGeneral) { conIdiomaGeneral = true; escuchar(); return; }
            if (e == 13 && !enLinea && Build.VERSION.SDK_INT >= 33) {
                try { rec.triggerModelDownload(pedido()); } catch (Exception ignorada) { }
                titulo.setText("Descargando el español");
                dicho.setText("Tu teléfono está bajando el español para entenderte sin internet. Mientras tanto, puedes escribirlo.");
                return;
            }
            if (e == 12 || e == 13 || e == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS || e == SpeechRecognizer.ERROR_AUDIO) { dialogoDelSistema(); return; }
            noEscuche(e);
        }
    }

    private void noEscuche(int e) {
        titulo.setText("No te escuché bien");
        dicho.setText("Toca el círculo para intentarlo otra vez." + (e != 0 ? " (Código " + e + ")" : ""));
        mic.setOnClickListener(v -> { dicho.setText(""); reintentos = 0; escuchar(); });
    }

    private void reiniciar() {
        if (rec != null) { try { rec.destroy(); } catch (Exception ignorada) { } rec = null; }
        titulo.setText("Te escucho…");
        mic.postDelayed(() -> { if (!termino) escuchar(); }, 400);
    }

    /** El cuadro de voz del sistema; si el teléfono no tiene ninguno, se abre la charla para escribir. */
    private void dialogoDelSistema() {
        if (termino) return;
        if (rec != null) { try { rec.destroy(); } catch (Exception ignorada) { } rec = null; }
        Intent i = pedido();
        i.putExtra(RecognizerIntent.EXTRA_PROMPT, "Cuéntale a Finti");
        try { startActivityForResult(i, PEDIR_DIALOGO); }
        catch (Exception sinDialogo) { abrirCharla(null); }
    }

    private static String primero(Bundle b) {
        ArrayList<String> l = b != null ? b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION) : null;
        return l != null && !l.isEmpty() ? l.get(0) : null;
    }

    // ---------- Salidas ----------
    private void abrirCharla(String texto) {
        if (termino) return;
        termino = true;
        Intent i = InicioActivity.abrirAccion(this, "charla");
        if (texto != null) i.putExtra(InicioActivity.EXTRA_DICHO, texto.length() > 800 ? texto.substring(0, 800) : texto);
        startActivity(i);
        finish();
        overridePendingTransition(0, 0);
    }

    private void cancelar() {
        termino = true;
        finish();
        overridePendingTransition(0, 0);
    }

    // ---------- Ayudas ----------
    private TextView texto(String t, int sp, int color, boolean negrita) {
        TextView v = new TextView(this);
        v.setText(t);
        v.setTextSize(sp);
        v.setTextColor(color);
        v.setGravity(Gravity.CENTER);
        if (negrita) v.setTypeface(Typeface.DEFAULT_BOLD);
        v.setPadding(0, dp(4), 0, dp(4));
        return v;
    }

    private Button boton(String t, View.OnClickListener l) {
        Button b = new Button(this);
        b.setText(t);
        b.setAllCaps(false);
        b.setTextColor(VIOLETA);
        b.setBackgroundColor(Color.TRANSPARENT);
        b.setOnClickListener(l);
        return b;
    }

    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }
}
