import fs from 'node:fs';
import path from 'node:path';

const androidAppDir = path.resolve('android/app');
const javaPkgDir = path.join(androidAppDir, 'src/main/java/dz/webetu/plus');
const gradlePath = path.join(androidAppDir, 'build.gradle');

if (!fs.existsSync(androidAppDir)) {
  console.error('android/app directory not found — run `npx cap add android` first.');
  process.exit(1);
}

fs.mkdirSync(javaPkgDir, { recursive: true });

// 1. Add AndroidX WorkManager dependency to android/app/build.gradle
if (fs.existsSync(gradlePath)) {
  let gradle = fs.readFileSync(gradlePath, 'utf8');
  const workDep = 'implementation "androidx.work:work-runtime:2.9.1"';
  if (!gradle.includes('androidx.work:work-runtime')) {
    gradle = gradle.replace(/dependencies\s*\{/, `dependencies {\n    ${workDep}`);
    fs.writeFileSync(gradlePath, gradle, 'utf8');
    console.log('Added androidx.work:work-runtime:2.9.1 to android/app/build.gradle');
  }
}

// 2. Write BackgroundSyncWorker.java (runs gently every 60 min via WorkManager with quiet hours & backoff)
const workerJava = `package dz.webetu.plus;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Build;

import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TimeZone;
import java.util.UUID;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

public class BackgroundSyncWorker extends Worker {
    public static final String PREFS_NAME = "progress_plus_bg_sync";
    public static final String WORK_NAME = "progress_plus_bg_sync_work";
    public static final String WORK_SPEC_VERSION = "60m_gentle_v3";
    public static final String AUTO_BOOK_NOW_WORK = "progress_plus_auto_book_now";
    public static final String AUTO_BOOK_SLOT_WORK = "progress_plus_auto_book_slot";
    public static final String ANTI_WASTE_BACKUP_WORK = "progress_plus_anti_waste_backup";
    private static final String CHANNEL_ID = "progress_alerts_v3";
    private static final String WEBETU_INFOS = "https://api-webetu.mesrs.dz/api/infos";
    private static final String DEFAULT_ONOU_BASE = "https://gs-api.onou.dz/api";
    private static final String HMAC_SECRET = "pUzHUW2WX54uCzhO8JC2eQ6g1Ol21upw";

    // Gentle rate-limiting & server-protection intervals
    private static final long BACKOFF_ON_PRESSURE_MS = 2L * 60L * 60L * 1000L;  // 2h pause if 429/5xx
    private static final long BILANS_CHECK_GAP_MS = 3L * 60L * 60L * 1000L;     // Check bilans every 3h
    private static final long EXAM_SCHED_CHECK_GAP_MS = 6L * 60L * 60L * 1000L; // Check exam schedule every 6h
    private static final long ADMIN_CHECK_GAP_MS = 6L * 60L * 60L * 1000L;      // Check absences/exclusions/quitus/housing/transport every 6h
    private static final long MEAL_CHECK_GAP_MS = 4L * 60L * 60L * 1000L;       // Check ONOU at most every 4h

    public BackgroundSyncWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    @NonNull
    @Override
    public Result doWork() {
        SharedPreferences prefs = getApplicationContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String token = prefs.getString("token", "");
        String uuid = prefs.getString("uuid", "");
        if (token == null || token.isEmpty() || uuid == null || uuid.isEmpty()) {
            return Result.success();
        }

        boolean localNotifEnabled = prefs.getBoolean("localNotifEnabled", true);
        boolean autoMealsEnabled = prefs.getBoolean("autoMealsEnabled", false);
        long now = System.currentTimeMillis();
        String mode = getInputData().getString("mode");

        // Exact-time anti-waste backup trigger (zero network needed)
        if ("anti_waste".equals(mode)) {
            if (autoMealsEnabled) {
                try {
                    JSONObject autoMeals = parseJsonObject(prefs.getString("autoMealsJson", "{}"));
                    TimeZone tz = TimeZone.getTimeZone("Africa/Algiers");
                    Calendar todayCal = Calendar.getInstance(tz);
                    SimpleDateFormat isoFmt = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
                    isoFmt.setTimeZone(tz);
                    String todayISO = isoFmt.format(todayCal.getTime());
                    maybeSendAntiWasteAlert(prefs, autoMeals, uuid, todayCal, todayISO, isoFmt, now);
                    ReminderScheduler.ensureNextAutoMealAlarms(getApplicationContext());
                } catch (Exception ignored) {}
            }
            return Result.success();
        }

        // Exact-time auto-booking trigger (fired right at user's scheduled booking minute)
        if ("auto_book".equals(mode)) {
            if (autoMealsEnabled && now >= prefs.getLong("backoffUntilMs", 0L)) {
                try {
                    runAutoMealBooking(prefs, token, uuid, now, true);
                } catch (Exception ignored) {}
            }
            return Result.success();
        }

        if (!localNotifEnabled && !autoMealsEnabled) {
            return Result.success();
        }

        long backoffUntil = prefs.getLong("backoffUntilMs", 0L);
        if (now < backoffUntil) {
            return Result.success();
        }

        // Respect quiet hours (00:00 - 06:59 Algeria time): avoid unnecessary overnight load on MESRS/ONOU
        TimeZone dzTz = TimeZone.getTimeZone("Africa/Algiers");
        int dzHour = Calendar.getInstance(dzTz).get(Calendar.HOUR_OF_DAY);
        if (dzHour < 7) {
            return Result.success();
        }

        try {
            if (localNotifEnabled) {
                checkAcademicUpdates(prefs, token, uuid, now);
            }
        } catch (AuthExpiredException | ServerBusyException e) {
            return Result.success();
        } catch (Exception ignored) {
        }

        try {
            if (autoMealsEnabled && System.currentTimeMillis() >= prefs.getLong("backoffUntilMs", 0L)) {
                runAutoMealBooking(prefs, token, uuid, now, false);
                ReminderScheduler.ensureNextAutoMealAlarms(getApplicationContext());
            }
        } catch (Exception ignored) {
        }

        return Result.success();
    }

    private static class AuthExpiredException extends Exception {}
    private static class ServerBusyException extends Exception {}

    private static class HttpResp {
        final int status;
        final String body;
        HttpResp(int status, String body) {
            this.status = status;
            this.body = body;
        }
    }

    private void pauseQuietly(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException ignored) {
            Thread.currentThread().interrupt();
        }
    }

    private void markServerPressure(SharedPreferences prefs) {
        prefs.edit().putLong("backoffUntilMs", System.currentTimeMillis() + BACKOFF_ON_PRESSURE_MS).apply();
    }

    private boolean isPressureStatus(int status) {
        return status == 429 || status == 502 || status == 503 || status == 504;
    }

    private boolean isTrustedUrl(String urlStr) {
        try {
            URL u = new URL(urlStr);
            if (!"https".equalsIgnoreCase(u.getProtocol())) return false;
            if (u.getUserInfo() != null) return false;
            int port = u.getPort();
            if (port != -1 && port != 443) return false;
            String host = u.getHost() != null ? u.getHost().toLowerCase(Locale.US) : "";
            if (host.isEmpty()) return false;
            return host.equals("mesrs.dz") || host.endsWith(".mesrs.dz")
                || host.equals("onou.dz") || host.endsWith(".onou.dz");
        } catch (Exception e) {
            return false;
        }
    }

    private String hmacSha256Hex(String secret, String message) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        byte[] raw = mac.doFinal(message.getBytes(StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder(raw.length * 2);
        for (byte b : raw) {
            sb.append(String.format(Locale.US, "%02x", b & 0xff));
        }
        return sb.toString();
    }

    private HttpResp httpRequest(String method, String urlStr, String bodyStr, String authHeader) throws Exception {
        if (!isTrustedUrl(urlStr)) throw new SecurityException("Untrusted host");
        String ts = String.valueOf(System.currentTimeMillis() / 1000L);
        String nonce = UUID.randomUUID().toString();
        String payload = bodyStr != null ? bodyStr : "";
        String sig = hmacSha256Hex(HMAC_SECRET, ts + "|" + nonce + "|" + payload);

        HttpURLConnection conn = (HttpURLConnection) new URL(urlStr).openConnection();
        conn.setInstanceFollowRedirects(false);
        conn.setRequestMethod(method);
        conn.setConnectTimeout(15000);
        conn.setReadTimeout(15000);
        conn.setRequestProperty("Content-Type", "application/json");
        conn.setRequestProperty("Accept", "application/json, text/plain, */*");
        conn.setRequestProperty("User-Agent", "okhttp/4.12.0");
        conn.setRequestProperty("X-Timestamp", ts);
        conn.setRequestProperty("X-Nonce", nonce);
        conn.setRequestProperty("X-Signature", sig);
        if (authHeader != null && !authHeader.isEmpty()) {
            conn.setRequestProperty("authorization", authHeader);
        }

        if (bodyStr != null && !"GET".equalsIgnoreCase(method)) {
            conn.setDoOutput(true);
            try (OutputStream os = conn.getOutputStream()) {
                os.write(bodyStr.getBytes(StandardCharsets.UTF_8));
            }
        }

        int status = conn.getResponseCode();
        InputStream is = (status >= 200 && status < 400) ? conn.getInputStream() : conn.getErrorStream();
        StringBuilder sb = new StringBuilder();
        if (is != null) {
            try (BufferedReader br = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8))) {
                String line;
                while ((line = br.readLine()) != null) sb.append(line);
            }
        }
        conn.disconnect();
        return new HttpResp(status, sb.toString());
    }

    private JSONArray getJsonArrayOrNull(SharedPreferences prefs, String urlStr, String authHeader) throws Exception {
        HttpResp resp = httpRequest("GET", urlStr, null, authHeader);
        if (resp.status == 401 || resp.status == 403) throw new AuthExpiredException();
        if (isPressureStatus(resp.status)) {
            markServerPressure(prefs);
            throw new ServerBusyException();
        }
        if (resp.status < 200 || resp.status >= 300 || resp.body == null || resp.body.trim().isEmpty()) return null;
        String trimmed = resp.body.trim();
        if (trimmed.startsWith("[")) return new JSONArray(trimmed);
        return null;
    }

    private JSONObject getJsonObjectOrFirst(SharedPreferences prefs, String urlStr, String authHeader) throws Exception {
        HttpResp resp = httpRequest("GET", urlStr, null, authHeader);
        if (resp.status == 401 || resp.status == 403) throw new AuthExpiredException();
        if (isPressureStatus(resp.status)) {
            markServerPressure(prefs);
            throw new ServerBusyException();
        }
        if (resp.status < 200 || resp.status >= 300 || resp.body == null || resp.body.trim().isEmpty()) return null;
        String trimmed = resp.body.trim();
        if (trimmed.startsWith("{")) return new JSONObject(trimmed);
        if (trimmed.startsWith("[")) {
            JSONArray arr = new JSONArray(trimmed);
            return arr.length() > 0 ? arr.optJSONObject(0) : null;
        }
        return null;
    }

    private void checkAcademicUpdates(SharedPreferences prefs, String token, String uuid, long now) throws Exception {
        String diaId = prefs.getString("diaId", "");
        if (diaId == null || diaId.isEmpty()) return;

        String ofId = prefs.getString("ofId", "");
        String nivId = prefs.getString("nivId", "");
        String encDia = URLEncoder.encode(diaId, "UTF-8");
        String encUuid = URLEncoder.encode(uuid, "UTF-8");

        // Gently space sequential requests (350ms) so we never burst the ministry API
        JSONArray exams = getJsonArrayOrNull(prefs, WEBETU_INFOS + "/planningSession/dia/" + encDia + "/noteExamens", token);
        pauseQuietly(350);
        JSONArray cc = getJsonArrayOrNull(prefs, WEBETU_INFOS + "/controleContinue/dia/" + encDia + "/notesCC", token);

        JSONArray bilans = null;
        JSONObject bilanAnnuel = null;
        boolean checkedBilans = false;
        if ((now - prefs.getLong("lastBilansCheckMs", 0L)) >= BILANS_CHECK_GAP_MS) {
            pauseQuietly(350);
            bilans = getJsonArrayOrNull(prefs, WEBETU_INFOS + "/bac/" + encUuid + "/dias/" + encDia + "/periode/bilans", token);
            pauseQuietly(350);
            bilanAnnuel = getJsonObjectOrFirst(prefs, WEBETU_INFOS + "/bac/" + encUuid + "/dia/" + encDia + "/annuel/bilan", token);
            checkedBilans = true;
        }

        JSONArray examSchedule = null;
        boolean checkedExamSched = false;
        if (ofId != null && !ofId.isEmpty() && nivId != null && !nivId.isEmpty()
            && (now - prefs.getLong("lastExamSchedCheckMs", 0L)) >= EXAM_SCHED_CHECK_GAP_MS) {
            pauseQuietly(350);
            String encOf = URLEncoder.encode(ofId, "UTF-8");
            String encNiv = URLEncoder.encode(nivId, "UTF-8");
            examSchedule = getJsonArrayOrNull(prefs, WEBETU_INFOS + "/Examens/" + encOf + "/niveau/" + encNiv + "/examens", token);
            checkedExamSched = true;
        }

        JSONArray absences = null;
        JSONArray exclusions = null;
        JSONObject quitus = null;
        JSONArray hebergements = null;
        JSONObject transport = null;
        boolean checkedAdmin = false;
        if ((now - prefs.getLong("lastAdminCheckMs", 0L)) >= ADMIN_CHECK_GAP_MS) {
            pauseQuietly(350);
            absences = getJsonArrayOrNull(prefs, WEBETU_INFOS + "/bac/" + encUuid + "/absences", token);
            pauseQuietly(350);
            exclusions = getJsonArrayOrNull(prefs, WEBETU_INFOS + "/bac/" + encUuid + "/exclusions", token);
            pauseQuietly(350);
            quitus = getJsonObjectOrFirst(prefs, WEBETU_INFOS + "/bac/" + encUuid + "/quitus", token);
            pauseQuietly(350);
            hebergements = getJsonArrayOrNull(prefs, WEBETU_INFOS + "/bac/" + encUuid + "/demandesHebregement", token);
            pauseQuietly(350);
            transport = getJsonObjectOrFirst(prefs, WEBETU_INFOS + "/demandeTransport/" + encUuid + "/" + encDia, token);
            checkedAdmin = true;
        }

        String lang = getAppLang(prefs);
        boolean baselineReady = prefs.getBoolean("academicBaselineReady", false);

        // 1. Grades diff (Exams + CC)
        JSONObject prevGrades = parseJsonObject(prefs.getString("gradeFingerprintsJson", "{}"));
        boolean hadPrevGrades = baselineReady || prevGrades.length() > 0;
        JSONObject nextGrades = copyJsonObject(prevGrades);
        List<String[]> gradeChanges = new ArrayList<>();

        if (exams != null) scanGrades(lang, exams, "ex", prevGrades, nextGrades, hadPrevGrades, gradeChanges);
        if (cc != null) scanGrades(lang, cc, "cc", prevGrades, nextGrades, hadPrevGrades, gradeChanges);

        emitGroupedNotifications(prefs, gradeChanges, tr(lang, "نقاط جديدة في PROGRES", "Nouvelles notes sur PROGRES", "New grades on PROGRES"));

        // 2. Appeals diff
        JSONObject prevAppeals = parseJsonObject(prefs.getString("appealFingerprintsJson", "{}"));
        boolean hadPrevAppeals = baselineReady || prevAppeals.length() > 0;
        JSONObject nextAppeals = copyJsonObject(prevAppeals);

        if (exams != null) scanAppeals(prefs, lang, exams, "ex", prevAppeals, nextAppeals, hadPrevAppeals);
        if (cc != null) scanAppeals(prefs, lang, cc, "cc", prevAppeals, nextAppeals, hadPrevAppeals);

        // 3. Bilans (Semester + Annual), Exam Schedule, and Official Admin Status diff
        JSONObject prevChanges = parseJsonObject(prefs.getString("changeFingerprintsJson", "{}"));
        boolean hadPrevChanges = baselineReady || prevChanges.length() > 0;
        JSONObject nextChanges = copyJsonObject(prevChanges);

        List<String[]> bilanChanges = new ArrayList<>();
        if (bilans != null) {
            for (int i = 0; i < bilans.length(); i++) {
                JSONObject b = bilans.optJSONObject(i);
                if (b == null) continue;
                String id = firstNonEmpty(b, "id", "periodeId", "periodeLibelleAr", "periodeLibelleFr");
                if (id.isEmpty()) continue;
                String moy = firstNonEmpty(b, "moyenne", "moyenneSn");
                String cred = firstNonEmpty(b, "creditAcquis", "credit");
                String dec = b.optString("typeDecisionLibelleAr", "");
                String sig = moy + "|" + cred + "|" + dec;
                String key = "bilan:" + id;
                nextChanges.put(key, sig);
                if (hadPrevChanges && !sig.equals(prevChanges.optString(key, ""))) {
                    String lbl = pickLangField(lang, b, "periodeLibelleAr", "periodeLibelleFr");
                    if (lbl.isEmpty()) lbl = tr(lang, "سداسي", "Semestre", "Semester");
                    String body = lbl + (!moy.isEmpty() ? (tr(lang, " • المعدل ", " • Moyenne ", " • Avg ") + moy) : "");
                    bilanChanges.add(new String[]{tr(lang, "تحديث كشف النقاط", "Relevé de notes mis à jour", "Transcript updated"), body});
                }
            }
        }
        if (bilanAnnuel != null) {
            String moy = firstNonEmpty(bilanAnnuel, "moyenne", "moyenneGenerale");
            if (!moy.isEmpty()) {
                String cred = firstNonEmpty(bilanAnnuel, "creditAcquis", "credit");
                String dec = bilanAnnuel.optString("typeDecisionLibelleAr", "");
                String sig = moy + "|" + cred + "|" + dec;
                nextChanges.put("bilanAnn", sig);
                if (hadPrevChanges && !sig.equals(prevChanges.optString("bilanAnn", ""))) {
                    String decDisp = pickLangField(lang, bilanAnnuel, "typeDecisionLibelleAr", "typeDecisionLibelleFr");
                    String body = tr(lang, "المعدل ", "Moyenne ", "Average ") + moy + (!decDisp.isEmpty() ? (" • " + decDisp) : "");
                    bilanChanges.add(new String[]{tr(lang, "صدور/تحديث الكشف السنوي", "Bilan annuel publié / mis à jour", "Annual transcript updated"), body});
                }
            }
        }
        emitGroupedNotifications(prefs, bilanChanges, tr(lang, "تحديث في كشوف النقاط", "Mise à jour des relevés", "Transcripts updated"));

        if (examSchedule != null && examSchedule.length() > 0) {
            JSONArray sigArr = new JSONArray();
            for (int i = 0; i < examSchedule.length(); i++) {
                JSONObject ex = examSchedule.optJSONObject(i);
                if (ex == null) continue;
                JSONArray row = new JSONArray();
                row.put(firstNonEmpty(ex, "mcLibelleAr", "mcLibelleFr", "libelle"));
                String dt = firstNonEmpty(ex, "dateExamen", "date");
                row.put(dt.length() > 10 ? dt.substring(0, 10) : dt);
                String tm = firstNonEmpty(ex, "heureDebut", "heure");
                row.put(tm.length() > 5 ? tm.substring(0, 5) : tm);
                row.put(firstNonEmpty(ex, "salle", "refLieuDesignation"));
                sigArr.put(row);
            }
            String examSchedSig = sigArr.toString();
            nextChanges.put("examSched", examSchedSig);
            if (hadPrevChanges && !examSchedSig.equals(prevChanges.optString("examSched", ""))) {
                int cnt = examSchedule.length();
                recordAndNotify(prefs,
                    tr(lang, "تحديث روزنامة الامتحانات", "Calendrier des examens mis à jour", "Exam schedule updated"),
                    tr(lang, "تم نشر أو تعديل " + cnt + " موعد امتحان", cnt + " date(s) d'examen publiée(s)", cnt + " exam date(s) published or updated"),
                    true);
            }
        }

        if (checkedAdmin) {
            if (absences != null) {
                int absCount = absences.length();
                String absSig = String.valueOf(absCount);
                String prevAbsStr = prevChanges.optString("absCount", "");
                nextChanges.put("absCount", absSig);
                if (hadPrevChanges && !prevAbsStr.isEmpty()) {
                    try {
                        if (absCount > Integer.parseInt(prevAbsStr)) {
                            JSONObject lastAbs = absCount > 0 ? absences.optJSONObject(absCount - 1) : null;
                            String mod = lastAbs != null ? pickLangField(lang, lastAbs, "mcLibelleAr", "mcLibelleFr") : "";
                            if (mod.isEmpty() && lastAbs != null) mod = firstNonEmpty(lastAbs, "matiere");
                            String body = !mod.isEmpty()
                                ? tr(lang, mod + " (الإجمالي: " + absCount + ")", mod + " (total : " + absCount + ")", mod + " (total: " + absCount + ")")
                                : tr(lang, "إجمالي الغيابات المسجلة: " + absCount, "Total des absences enregistrées : " + absCount, "Total recorded absences: " + absCount);
                            recordAndNotify(prefs, tr(lang, "تسجيل غياب إداري جديد", "Nouvelle absence enregistrée", "New official absence"), body, true);
                        }
                    } catch (Exception ignored) {}
                }
            }
            if (exclusions != null) {
                int excCount = exclusions.length();
                String excSig = String.valueOf(excCount);
                String prevExcStr = prevChanges.optString("excCount", "");
                nextChanges.put("excCount", excSig);
                if (hadPrevChanges && !prevExcStr.isEmpty()) {
                    try {
                        if (excCount > Integer.parseInt(prevExcStr)) {
                            JSONObject lastExc = excCount > 0 ? exclusions.optJSONObject(excCount - 1) : null;
                            String mod = lastExc != null ? pickLangField(lang, lastExc, "mcLibelleAr", "mcLibelleFr") : "";
                            if (mod.isEmpty() && lastExc != null) mod = firstNonEmpty(lastExc, "matiere");
                            String body = !mod.isEmpty()
                                ? tr(lang, "تم تسجيل إقصاء في: " + mod, "Exclusion enregistrée en : " + mod, "Exclusion recorded in: " + mod)
                                : tr(lang, "تم تسجيل حالة إقصاء جديدة (" + excCount + ")", "Nouvelle exclusion enregistrée (" + excCount + ")", "New exclusion recorded (" + excCount + ")");
                            recordAndNotify(prefs, tr(lang, "تنبيه إقصاء إداري", "Alerte d'exclusion", "Administrative exclusion alert"), body, true);
                        }
                    } catch (Exception ignored) {}
                }
            }
            if (quitus != null) {
                String[] qKeys = new String[]{"sit_dep", "sit_bf", "sit_bc", "sit_ru", "sit_brs"};
                JSONArray qArr = new JSONArray();
                for (String k : qKeys) {
                    qArr.put(quitus.isNull(k) ? JSONObject.NULL : quitus.opt(k));
                }
                String qSig = qArr.toString();
                String prevQ = prevChanges.optString("quitus", "");
                nextChanges.put("quitus", qSig);
                if (hadPrevChanges && !prevQ.isEmpty() && !prevQ.equals(qSig)) {
                    recordAndNotify(prefs,
                        tr(lang, "تحديث تبرئة الذمة (Quitus)", "Mise à jour du Quitus", "Clearance (Quitus) updated"),
                        tr(lang, "تم تغيير حالة إحدى مصالح تبرئة الذمة", "Le statut d'un service du quitus a changé", "One of your clearance services changed status"),
                        true);
                }
            }
            if (hebergements != null) {
                JSONObject curH = null;
                for (int i = hebergements.length() - 1; i >= 0; i--) {
                    JSONObject h = hebergements.optJSONObject(i);
                    if (h != null && !firstNonEmpty(h, "idResidance").isEmpty()) {
                        curH = h;
                        break;
                    }
                }
                if (curH == null && hebergements.length() > 0) {
                    curH = hebergements.optJSONObject(hebergements.length() - 1);
                }
                String hebSig = hebergements.length() + "|"
                    + (curH != null ? firstNonEmpty(curH, "idResidance") : "") + "|"
                    + (curH != null ? firstNonEmpty(curH, "decisionAr", "decision", "accepte") : "") + "|"
                    + (curH != null ? firstNonEmpty(curH, "situationAr", "etatAr", "etat", "statut") : "") + "|"
                    + (curH != null ? firstNonEmpty(curH, "llAffectation") : "") + "|"
                    + (curH != null ? firstNonEmpty(curH, "pavillon", "bloc") : "") + "|"
                    + (curH != null ? firstNonEmpty(curH, "chambre", "numeroChambre") : "");
                String prevHeb = prevChanges.optString("hebSig", "");
                nextChanges.put("hebSig", hebSig);
                if (hadPrevChanges && !prevHeb.isEmpty() && !prevHeb.equals(hebSig)) {
                    String dec = curH != null ? ("ar".equals(lang)
                        ? firstNonEmpty(curH, "decisionAr", "situationAr", "etatAr", "decision")
                        : firstNonEmpty(curH, "decision", "situation", "etat", "decisionAr", "situationAr")) : "";
                    String body = !dec.isEmpty()
                        ? tr(lang, "الحالة الجديدة: " + dec, "Nouveau statut : " + dec, "New status: " + dec)
                        : tr(lang, "طرأ تحديث على وضعية الإيواء والإقامة الجامعية", "Votre dossier d'hébergement a été mis à jour", "Your university housing status was updated");
                    recordAndNotify(prefs, tr(lang, "تحديث طلب الإيواء الجامعي", "Mise à jour de l'hébergement", "Housing status updated"), body, true);
                }
            }
            if (transport != null) {
                String transSig = firstNonEmpty(transport, "id") + "|"
                    + firstNonEmpty(transport, "decisionAr", "decision", "accepte") + "|"
                    + firstNonEmpty(transport, "etatAr", "etat", "statut") + "|"
                    + firstNonEmpty(transport, "valide") + "|"
                    + firstNonEmpty(transport, "paye");
                String prevTrans = prevChanges.optString("transSig", "");
                nextChanges.put("transSig", transSig);
                if (hadPrevChanges && !prevTrans.isEmpty() && !prevTrans.equals(transSig)) {
                    String dec = "ar".equals(lang)
                        ? firstNonEmpty(transport, "decisionAr", "etatAr", "decision", "etat")
                        : firstNonEmpty(transport, "decision", "etat", "decisionAr", "etatAr");
                    String body = !dec.isEmpty()
                        ? tr(lang, "الحالة الجديدة: " + dec, "Nouveau statut : " + dec, "New status: " + dec)
                        : tr(lang, "طرأ تحديث على وضعية اشتراك النقل الجامعي", "Votre abonnement au transport a été mis à jour", "Your campus transport subscription was updated");
                    recordAndNotify(prefs, tr(lang, "تحديث طلب النقل الجامعي", "Mise à jour du transport", "Campus transport updated"), body, true);
                }
            }
        }

        SharedPreferences.Editor ed = prefs.edit()
            .putBoolean("academicBaselineReady", true)
            .putString("gradeFingerprintsJson", nextGrades.toString())
            .putString("appealFingerprintsJson", nextAppeals.toString())
            .putString("changeFingerprintsJson", nextChanges.toString());
        if (checkedBilans) ed.putLong("lastBilansCheckMs", now);
        if (checkedExamSched) ed.putLong("lastExamSchedCheckMs", now);
        if (checkedAdmin) ed.putLong("lastAdminCheckMs", now);
        ed.apply();
    }

    private static String getAppLang(SharedPreferences prefs) {
        String l = prefs.getString("lang", "ar");
        return ("fr".equals(l) || "en".equals(l)) ? l : "ar";
    }

    private static String tr(String lang, String ar, String fr, String en) {
        if ("fr".equals(lang)) return fr;
        if ("en".equals(lang)) return en;
        return ar;
    }

    private static String pickLangField(String lang, JSONObject obj, String arKey, String frKey) {
        if (obj == null) return "";
        return "ar".equals(lang) ? firstNonEmpty(obj, arKey, frKey) : firstNonEmpty(obj, frKey, arKey);
    }

    private void scanGrades(String lang, JSONArray arr, String prefix, JSONObject prev, JSONObject next, boolean hadPrev, List<String[]> out) throws Exception {
        for (int i = 0; i < arr.length(); i++) {
            JSONObject item = arr.optJSONObject(i);
            if (item == null) continue;
            String id = firstNonEmpty(item, "id", "mcId", "rattachementMcId", "mcLibelleAr", "mcLibelleFr");
            String val = firstNonEmpty(item, "noteExamen", "note", "moyenne");
            if (id.isEmpty() || val.isEmpty()) continue;
            String key = prefix + ":" + id;
            next.put(key, val);
            if (hadPrev && !val.equals(prev.optString(key, ""))) {
                String label = "ar".equals(lang)
                    ? firstNonEmpty(item, "mcLibelleAr", "rattachementMcMcLibelleAr", "mcLibelleFr")
                    : firstNonEmpty(item, "mcLibelleFr", "rattachementMcMcLibelleFr", "mcLibelleAr");
                if (label.isEmpty()) label = tr(lang, "مقياس", "Module", "Module");
                String title = "ex".equals(prefix)
                    ? tr(lang, "نقطة امتحان جديدة", "Nouvelle note d'examen", "New exam grade")
                    : tr(lang, "نقطة مراقبة مستمرة", "Nouvelle note de CC", "New continuous assessment grade");
                out.add(new String[]{title, label + ": " + val + "/20"});
            }
        }
    }

    private void scanAppeals(SharedPreferences prefs, String lang, JSONArray arr, String prefix, JSONObject prev, JSONObject next, boolean hadPrev) throws Exception {
        for (int i = 0; i < arr.length(); i++) {
            JSONObject item = arr.optJSONObject(i);
            if (item == null) continue;
            String id = firstNonEmpty(item, "id", "mcId", "rattachementMcId", "mcLibelleAr");
            if (id.isEmpty()) continue;
            boolean accepted = item.optBoolean("recoursAccorde", false);
            boolean pending = item.optBoolean("recoursDemande", false) || !item.optString("recoursEtat", "").isEmpty();
            String st = accepted ? "accepted" : (pending ? "pending" : "none");
            String key = prefix + ":" + id;
            next.put(key, st);
            String prevVal = prev.optString(key, "");
            if (hadPrev && !prevVal.isEmpty() && !prevVal.equals(st) && "accepted".equals(st)) {
                String label = pickLangField(lang, item, "mcLibelleAr", "mcLibelleFr");
                if (label.isEmpty()) label = tr(lang, "مقياس", "Module", "Module");
                String body = "cc".equals(prefix)
                    ? tr(lang, "تمت مراجعة نقطة المراقبة: " + label, "Note de CC révisée : " + label, "Revised CC grade: " + label)
                    : tr(lang, "تمت مراجعة نقطة " + label, "Note révisée : " + label, "Revised grade: " + label);
                recordAndNotify(prefs, tr(lang, "تم قبول الطعن", "Recours accepté", "Appeal accepted"), body, true);
            }
        }
    }

    private void emitGroupedNotifications(SharedPreferences prefs, List<String[]> changes, String groupTitle) {
        if (changes.isEmpty()) return;
        String lang = getAppLang(prefs);
        if (changes.size() <= 2) {
            for (String[] ch : changes) {
                recordAndNotify(prefs, ch[0], ch[1], true);
            }
        } else {
            for (String[] ch : changes) {
                recordAndNotify(prefs, ch[0], ch[1], false);
            }
            int n = changes.size();
            postOsNotification(groupTitle, tr(lang,
                "تم رصد " + n + " تحديثات جديدة — افتح التطبيق للتفاصيل",
                n + " nouvelles mises à jour détectées — ouvrez l'application",
                n + " new updates detected — open the app for details"));
        }
    }

    private static final String[] DAYS_AR = new String[]{"الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"};
    private static final String[] DAYS_FR = new String[]{"Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"};
    private static final String[] DAYS_EN = new String[]{"Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"};

    private static String dayNameForLang(String lang, int idx) {
        int i = ((idx % 7) + 7) % 7;
        if ("fr".equals(lang)) return DAYS_FR[i];
        if ("en".equals(lang)) return DAYS_EN[i];
        return DAYS_AR[i];
    }

    private static long computeUserSeed(String uuid) {
        String s = (uuid != null && !uuid.isEmpty()) ? uuid : "student";
        long h = 2166136261L;
        for (int i = 0; i < s.length(); i++) {
            h ^= (s.charAt(i) & 0xFFFF);
            h = (h * 16777619L) & 0xFFFFFFFFL;
        }
        return h;
    }

    private static int getAutoBookMinuteOfDay(String uuid) {
        return 510 + (int) (computeUserSeed(uuid) % 810L);
    }

    private static int getAntiWasteMinuteOfDay(String uuid) {
        return getAutoBookMinuteOfDay(uuid) - 15;
    }

    private static String formatMinuteOfDay(int mins) {
        int m = Math.max(0, Math.min(1439, mins));
        return String.format(Locale.US, "%02d:%02d", m / 60, m % 60);
    }

    private boolean maybeSendAntiWasteAlert(SharedPreferences prefs, JSONObject autoMeals, String uuid, Calendar todayCal, String todayISO, SimpleDateFormat isoFmt, long now) {
        if (todayISO.equals(prefs.getString("antiWasteAlertDate", ""))) return false;
        String lastAutoDate = autoMeals.optString("lastAutoDate", "");
        if (todayISO.equals(lastAutoDate)) return false;

        int dzNowMin = todayCal.get(Calendar.HOUR_OF_DAY) * 60 + todayCal.get(Calendar.MINUTE);
        int antiWasteMin = getAntiWasteMinuteOfDay(uuid);
        // Only fire at or after (autoBookMin - 15) on the user's renewal day
        if (dzNowMin < antiWasteMin) return false;

        int renewThreshold = Math.min(2, Math.max(0, autoMeals.optInt("renewThreshold", 0)));
        int batchDays = Math.min(3, Math.max(1, autoMeals.optInt("batchDays", 3)));
        JSONObject plan = autoMeals.optJSONObject("plan");
        if (plan == null) return false;

        Set<String> knownDates = new HashSet<>();
        JSONArray knownArr = autoMeals.optJSONArray("knownBookedDates");
        if (knownArr != null) {
            for (int i = 0; i < knownArr.length(); i++) {
                String dt = knownArr.optString(i, "");
                if (!dt.isEmpty()) knownDates.add(dt);
            }
        }
        int futureCovered = 0;
        for (String dt : knownDates) {
            if (dt.compareTo(todayISO) > 0) futureCovered++;
        }
        if (futureCovered > renewThreshold) return false;

        String lang = getAppLang(prefs);
        List<String> targetDayNames = new ArrayList<>();
        boolean hasWeekend = false;
        for (int off = 1; off <= batchDays; off++) {
            Calendar d = (Calendar) todayCal.clone();
            d.add(Calendar.DAY_OF_MONTH, off);
            String iso = isoFmt.format(d.getTime());
            if (knownDates.contains(iso)) continue;
            int jsDay = d.get(Calendar.DAY_OF_WEEK) - 1;
            JSONObject dayPlan = plan.optJSONObject(String.valueOf(jsDay));
            if (dayPlan == null) continue;
            boolean hasAny = false;
            for (int mId = 1; mId <= 3; mId++) {
                JSONObject slot = dayPlan.optJSONObject(String.valueOf(mId));
                if (slot != null && slot.optBoolean("enabled", false)) {
                    hasAny = true;
                    break;
                }
            }
            if (hasAny) {
                targetDayNames.add(dayNameForLang(lang, jsDay));
                if (jsDay == 5 || jsDay == 6) hasWeekend = true;
            }
        }
        if (targetDayNames.isEmpty()) return false;

        StringBuilder daysStr = new StringBuilder();
        String sep = "ar".equals(lang) ? "، " : ", ";
        for (int i = 0; i < targetDayNames.size(); i++) {
            if (i > 0) daysStr.append(sep);
            daysStr.append(targetDayNames.get(i));
        }
        String batchText = batchDays == 1
            ? tr(lang, "يوم واحد", "1 jour", "1 day")
            : (batchDays == 2 ? tr(lang, "يومين متتاليين", "2 jours consécutifs", "2 consecutive days") : tr(lang, "3 أيام متتالية", "3 jours consécutifs", "3 consecutive days"));
        int bookMin = getAutoBookMinuteOfDay(uuid);
        String slotStr = formatMinuteOfDay(dzNowMin >= bookMin ? Math.min(1439, dzNowMin + 15) : bookMin);
        String title = hasWeekend
            ? tr(lang, "تنبيه قبل الحجز التلقائي (بعد 15 دقيقة) • الويكند", "Rappel avant auto-réservation (dans 15 min) • Week-end", "Auto-booking reminder (in 15 min) • Weekend")
            : tr(lang, "تنبيه قبل الحجز التلقائي (بعد 15 دقيقة)", "Rappel avant auto-réservation (dans 15 min)", "Auto-booking reminder (in 15 min)");
        String body = tr(lang,
            "سيتم الحجز التلقائي لـ " + batchText + " (" + daysStr + ") الساعة " + slotStr + "، تأكد من إلغاء الحجز التلقائي إذا لم تكن ستستفيد من الحجوزات 😁",
            "Réservation auto prévue pour " + batchText + " (" + daysStr + ") à " + slotStr + ". Désactivez-la si vous ne prenez pas vos repas 😁",
            "Auto-booking will reserve " + batchText + " (" + daysStr + ") at " + slotStr + ". Pause it if you won't use these meals 😁");

        // Give the user a guaranteed 15-minute grace window to cancel before booking runs
        prefs.edit()
            .putString("antiWasteAlertDate", todayISO)
            .putLong("deferBookingUntilMs", now + 15L * 60L * 1000L)
            .apply();
        recordAndNotify(prefs, title, body, true);
        try {
            ReminderScheduler.ensureNextAutoMealAlarms(getApplicationContext());
        } catch (Exception ignored) {}
        return true;
    }

    private void runAutoMealBooking(SharedPreferences prefs, String progresToken, String uuid, long now, boolean isExactTrigger) throws Exception {
        String wilaya = prefs.getString("wilaya", "");
        String residence = prefs.getString("residence", "");
        if ((wilaya == null || wilaya.isEmpty()) && (residence == null || residence.isEmpty())) return;

        JSONObject autoMeals = parseJsonObject(prefs.getString("autoMealsJson", "{}"));

        TimeZone tz = TimeZone.getTimeZone("Africa/Algiers");
        Calendar todayCal = Calendar.getInstance(tz);
        SimpleDateFormat isoFmt = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        isoFmt.setTimeZone(tz);
        String todayISO = isoFmt.format(todayCal.getTime());

        String lastAutoDate = autoMeals.optString("lastAutoDate", "");
        if (todayISO.equals(lastAutoDate)) return;

        // If we already verified today that enough future days are booked, skip periodic ONOU checks (exact triggers still verify)
        if (!isExactTrigger && todayISO.equals(prefs.getString("mealVerifiedOkDate", ""))) return;

        // 1. Fallback 15-min pre-booking anti-waste alert (zero ONOU requests; runs even if depot cache isn't set yet)
        if (maybeSendAntiWasteAlert(prefs, autoMeals, uuid, todayCal, todayISO, isoFmt, now)) {
            return;
        }

        String defaultDepot = autoMeals.optString("defaultDepotId", "");

        // 2. Staggered per-user booking slot (08:30 - 22:00 Algeria time) + 15-min grace guard:
        int dzNowMin = todayCal.get(Calendar.HOUR_OF_DAY) * 60 + todayCal.get(Calendar.MINUTE);
        int userBookMin = getAutoBookMinuteOfDay(uuid);
        if (dzNowMin < userBookMin) return;
        long deferUntil = prefs.getLong("deferBookingUntilMs", 0L);
        if (now < deferUntil) {
            try {
                ReminderScheduler.ensureNextAutoMealAlarms(getApplicationContext());
            } catch (Exception ignored) {}
            return;
        }

        // Throttle periodic ONOU checks to at most once every 2 hours; exact booking slot trigger runs immediately!
        if (!isExactTrigger && (now - prefs.getLong("lastMealCheckMs", 0L)) < (2L * 60L * 60L * 1000L)) return;
        prefs.edit().putLong("lastMealCheckMs", now).apply();

        String onouBase = prefs.getString("onouBase", DEFAULT_ONOU_BASE);
        if (onouBase == null || onouBase.isEmpty() || !isTrustedUrl(onouBase)) onouBase = DEFAULT_ONOU_BASE;

        String onouToken = prefs.getString("onouToken", "");
        if (onouToken == null || onouToken.isEmpty()) {
            onouToken = loginOnou(onouBase, uuid, wilaya, residence, progresToken);
            if (onouToken != null && !onouToken.isEmpty()) {
                prefs.edit().putString("onouToken", onouToken).apply();
            }
        }

        JSONArray existingRes = fetchOnouReservations(prefs, onouBase, uuid, wilaya, residence, progresToken, onouToken);
        if (existingRes == null) return; // Network error or server busy

        Set<String> futureDays = new HashSet<>();
        Set<String> existingKeys = new HashSet<>();

        for (int i = 0; i < existingRes.length(); i++) {
            JSONObject r = existingRes.optJSONObject(i);
            if (r == null) continue;
            String rawDt = firstNonEmpty(r, "date_reserve", "date");
            String dt = rawDt.length() >= 10 ? rawDt.substring(0, 10) : rawDt;
            if (dt.compareTo(todayISO) > 0) futureDays.add(dt);
            int mealId = extractMealId(r);
            if (!dt.isEmpty() && mealId > 0) existingKeys.add(dt + "_" + mealId);
        }

        int renewThreshold = Math.min(2, Math.max(0, autoMeals.optInt("renewThreshold", 0)));
        if (futureDays.size() > renewThreshold) {
            JSONArray knownArr = new JSONArray();
            for (String dt : futureDays) knownArr.put(dt);
            autoMeals.put("knownBookedDates", knownArr);
            prefs.edit()
                .putString("autoMealsJson", autoMeals.toString())
                .putString("mealVerifiedOkDate", todayISO)
                .apply();
            return;
        }

        int batchDays = Math.min(3, Math.max(1, autoMeals.optInt("batchDays", 3)));
        JSONObject plan = autoMeals.optJSONObject("plan");
        if (plan == null) return;

        String defaultRuDepot = autoMeals.optString("defaultRuDepotId", "");
        Set<String> centralOnlyDepots = new HashSet<>();
        JSONArray centralArr = autoMeals.optJSONArray("centralOnlyDepotIds");
        if (centralArr != null) {
            for (int ci = 0; ci < centralArr.length(); ci++) {
                String cid = centralArr.optString(ci, "");
                if (!cid.isEmpty()) centralOnlyDepots.add(cid);
            }
        }

        Map<String, List<String>> groups = new HashMap<>();
        Map<String, Object[]> groupMeta = new HashMap<>();

        for (int off = 1; off <= batchDays; off++) {
            Calendar d = (Calendar) todayCal.clone();
            d.add(Calendar.DAY_OF_MONTH, off);
            String iso = isoFmt.format(d.getTime());
            int jsDay = d.get(Calendar.DAY_OF_WEEK) - 1; // Sunday=0 .. Saturday=6
            JSONObject dayPlan = plan.optJSONObject(String.valueOf(jsDay));
            if (dayPlan == null) continue;

            for (int mId = 1; mId <= 3; mId++) {
                JSONObject slot = dayPlan.optJSONObject(String.valueOf(mId));
                if (slot == null || !slot.optBoolean("enabled", false)) continue;
                if (existingKeys.contains(iso + "_" + mId)) continue;
                String dep = slot.optString("depotId", "");
                if ((mId == 1 || mId == 3) && !defaultRuDepot.isEmpty() && (dep.isEmpty() || centralOnlyDepots.contains(dep))) {
                    dep = defaultRuDepot;
                }
                if (dep.isEmpty()) dep = defaultDepot;
                if (dep.isEmpty()) continue;

                String gk = mId + "_" + dep;
                if (!groups.containsKey(gk)) {
                    groups.put(gk, new ArrayList<>());
                    groupMeta.put(gk, new Object[]{mId, parseNumOrString(dep)});
                }
                groups.get(gk).add(iso);
            }
        }

        if (groups.isEmpty()) {
            prefs.edit().putString("mealVerifiedOkDate", todayISO).apply();
            return;
        }

        if (onouToken == null || onouToken.isEmpty()) {
            onouToken = loginOnou(onouBase, uuid, wilaya, residence, progresToken);
            if (onouToken == null || onouToken.isEmpty()) return;
            prefs.edit().putString("onouToken", onouToken).apply();
        }

        int bookedCount = 0;
        Set<String> newlyBookedDates = new HashSet<>(futureDays);
        for (Map.Entry<String, List<String>> entry : groups.entrySet()) {
            Object[] meta = groupMeta.get(entry.getKey());
            if (meta == null) continue;
            List<String> dates = entry.getValue();
            int limit = Math.min(3, dates.size());

            JSONArray details = new JSONArray();
            for (int i = 0; i < limit; i++) {
                JSONObject item = new JSONObject();
                item.put("date_reserve", dates.get(i));
                item.put("menu_type", meta[0]);
                item.put("idDepot", meta[1]);
                details.put(item.toString());
            }

            JSONObject body = buildOnouPayload(uuid, wilaya, residence, progresToken);
            body.put("details", details);

            pauseQuietly(350);
            HttpResp resp = httpRequest("POST", onouBase + "/reservemeal", body.toString(), "Bearer " + onouToken);
            if (isPressureStatus(resp.status)) {
                markServerPressure(prefs);
                break;
            }
            if (resp.status == 401 || resp.status == 403) {
                onouToken = loginOnou(onouBase, uuid, wilaya, residence, progresToken);
                if (onouToken != null && !onouToken.isEmpty()) {
                    prefs.edit().putString("onouToken", onouToken).apply();
                    pauseQuietly(350);
                    resp = httpRequest("POST", onouBase + "/reservemeal", body.toString(), "Bearer " + onouToken);
                }
            }
            if (resp.status >= 200 && resp.status < 300) {
                bookedCount += limit;
                for (int i = 0; i < limit; i++) newlyBookedDates.add(dates.get(i));
            } else if (limit > 1 && resp.status != 401 && resp.status != 403) {
                // Retry date-by-date so one rejected/closed date doesn't block the others
                for (int i = 0; i < limit; i++) {
                    JSONArray singleArr = new JSONArray();
                    JSONObject singleItem = new JSONObject();
                    singleItem.put("date_reserve", dates.get(i));
                    singleItem.put("menu_type", meta[0]);
                    singleItem.put("idDepot", meta[1]);
                    singleArr.put(singleItem.toString());
                    JSONObject singleBody = buildOnouPayload(uuid, wilaya, residence, progresToken);
                    singleBody.put("details", singleArr);
                    pauseQuietly(250);
                    HttpResp sResp = httpRequest("POST", onouBase + "/reservemeal", singleBody.toString(), "Bearer " + onouToken);
                    if (isPressureStatus(sResp.status)) {
                        markServerPressure(prefs);
                        break;
                    }
                    if (sResp.status >= 200 && sResp.status < 300) {
                        bookedCount += 1;
                        newlyBookedDates.add(dates.get(i));
                    }
                }
            }
        }

        if (bookedCount > 0) {
            JSONArray knownArr = new JSONArray();
            for (String dt : newlyBookedDates) knownArr.put(dt);
            autoMeals.put("lastAutoDate", todayISO);
            autoMeals.put("knownBookedDates", knownArr);
            prefs.edit()
                .putString("autoMealsJson", autoMeals.toString())
                .putString("mealVerifiedOkDate", todayISO)
                .apply();
            try {
                ReminderScheduler.ensureNextAutoMealAlarms(getApplicationContext());
            } catch (Exception ignored) {}
            String lang = getAppLang(prefs);
            recordAndNotify(prefs,
                tr(lang, "حجز الوجبات التلقائي", "Auto-réservation repas", "Auto meal booking"),
                tr(lang, "تم حجز " + bookedCount + " وجبة بنجاح في الخلفية", bookedCount + " repas réservé(s) en arrière-plan", bookedCount + " meal(s) booked in the background"),
                true);
        }
    }

    private JSONObject buildOnouPayload(String uuid, String wilaya, String residence, String progresToken) throws Exception {
        JSONObject p = new JSONObject();
        p.put("uuid", uuid);
        p.put("wilaya", (wilaya != null && !wilaya.isEmpty()) ? parseNumOrString(wilaya) : JSONObject.NULL);
        p.put("residence", (residence != null && !residence.isEmpty()) ? parseNumOrString(residence) : JSONObject.NULL);
        p.put("token", progresToken);
        return p;
    }

    private Object parseNumOrString(String v) {
        try {
            return Long.parseLong(v.trim());
        } catch (Exception e) {
            return v.trim();
        }
    }

    private String loginOnou(String onouBase, String uuid, String wilaya, String residence, String progresToken) {
        try {
            JSONObject payload = buildOnouPayload(uuid, wilaya, residence, progresToken);
            HttpResp resp = httpRequest("POST", onouBase + "/loginpwebetu", payload.toString(), null);
            if (resp.status >= 200 && resp.status < 300 && resp.body != null) {
                JSONObject obj = new JSONObject(resp.body);
                String tok = obj.optString("token", "");
                if (tok.isEmpty() && obj.optJSONObject("data") != null) {
                    tok = obj.optJSONObject("data").optString("token", "");
                }
                return tok;
            }
        } catch (Exception ignored) {}
        return "";
    }

    private JSONArray fetchOnouReservations(SharedPreferences prefs, String onouBase, String uuid, String wilaya, String residence, String progresToken, String onouToken) {
        try {
            StringBuilder qs = new StringBuilder();
            qs.append("uuid=").append(URLEncoder.encode(uuid, "UTF-8"));
            qs.append("&token=").append(URLEncoder.encode(progresToken, "UTF-8"));
            if (wilaya != null && !wilaya.isEmpty()) qs.append("&wilaya=").append(URLEncoder.encode(wilaya, "UTF-8"));
            if (residence != null && !residence.isEmpty()) qs.append("&residence=").append(URLEncoder.encode(residence, "UTF-8"));

            String[] tokens = new String[]{progresToken, onouToken};
            for (String tok : tokens) {
                if (tok == null || tok.isEmpty()) continue;
                HttpResp resp = httpRequest("GET", onouBase + "/meal-reservations/student?" + qs, null, "Bearer " + tok);
                if (isPressureStatus(resp.status)) {
                    markServerPressure(prefs);
                    return null;
                }
                if (resp.status >= 200 && resp.status < 300 && resp.body != null) {
                    String trimmed = resp.body.trim();
                    if (trimmed.startsWith("[")) return new JSONArray(trimmed);
                    if (trimmed.startsWith("{")) {
                        JSONObject obj = new JSONObject(trimmed);
                        if (obj.optJSONArray("data") != null) return obj.optJSONArray("data");
                        if (obj.optJSONObject("data") != null && obj.optJSONObject("data").optJSONArray("reservations") != null) {
                            return obj.optJSONObject("data").optJSONArray("reservations");
                        }
                        if (obj.optJSONArray("reservations") != null) return obj.optJSONArray("reservations");
                    }
                    return new JSONArray();
                }
            }
        } catch (Exception ignored) {}
        return null;
    }

    private int extractMealId(JSONObject r) {
        int direct = r.optInt("menu_type", r.optInt("mealId", r.optInt("type_repas", 0)));
        if (direct >= 1 && direct <= 3) return direct;
        String lbl = (r.optString("mealtype_fr", "") + " " + r.optString("mealtype_ar", "") + " " + r.optString("mealLabel", "")).toLowerCase(Locale.US);
        if (lbl.contains("petit") || lbl.contains("فطور")) return 1;
        if (lbl.contains("déjeuner") || lbl.contains("dejeuner") || lbl.contains("غداء")) return 2;
        if (lbl.contains("dîner") || lbl.contains("diner") || lbl.contains("عشاء")) return 3;
        return 0;
    }

    public static void appendPendingNotif(SharedPreferences prefs, String title, String body) {
        try {
            JSONArray q = new JSONArray(prefs.getString("pendingNotifsJson", "[]"));
            TimeZone tz = TimeZone.getTimeZone("Africa/Algiers");
            SimpleDateFormat hm = new SimpleDateFormat("HH:mm", Locale.US);
            hm.setTimeZone(tz);
            JSONObject item = new JSONObject();
            item.put("id", "bg_" + System.currentTimeMillis() + "_" + (int) (Math.random() * 9999));
            item.put("title", title);
            item.put("body", body);
            item.put("time", hm.format(Calendar.getInstance(tz).getTime()));
            item.put("read", false);
            q.put(item);
            prefs.edit().putString("pendingNotifsJson", q.toString()).apply();
        } catch (Exception ignored) {}
    }

    private void recordAndNotify(SharedPreferences prefs, String title, String body, boolean fireOs) {
        appendPendingNotif(prefs, title, body);
        if (fireOs) postOsNotification(title, body);
    }

    private void postOsNotification(String title, String body) {
        int nid = (int) (60000 + (System.currentTimeMillis() % 30000));
        ReminderAlarmReceiver.postNotification(getApplicationContext(), nid, title, body);
    }

    private static String firstNonEmpty(JSONObject obj, String... keys) {
        for (String k : keys) {
            if (obj.has(k) && !obj.isNull(k)) {
                String v = String.valueOf(obj.opt(k)).trim();
                if (!v.isEmpty() && !"null".equalsIgnoreCase(v)) return v;
            }
        }
        return "";
    }

    private JSONObject parseJsonObject(String raw) {
        try {
            return new JSONObject(raw != null && !raw.isEmpty() ? raw : "{}");
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    private JSONObject copyJsonObject(JSONObject src) {
        JSONObject out = new JSONObject();
        try {
            Iterator<String> it = src.keys();
            while (it.hasNext()) {
                String k = it.next();
                out.put(k, src.opt(k));
            }
        } catch (Exception ignored) {}
        return out;
    }
}
`;

fs.writeFileSync(path.join(javaPkgDir, 'BackgroundSyncWorker.java'), workerJava, 'utf8');

// 3. Write BackgroundSyncPlugin.java (Capacitor Plugin bridge)
const pluginJava = `package dz.webetu.plus;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;

import androidx.work.Constraints;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.concurrent.TimeUnit;

@CapacitorPlugin(name = "BackgroundSync")
public class BackgroundSyncPlugin extends Plugin {

    @PluginMethod
    public void configure(PluginCall call) {
        Context ctx = getContext();
        SharedPreferences prefs = ctx.getSharedPreferences(BackgroundSyncWorker.PREFS_NAME, Context.MODE_PRIVATE);

        String token = call.getString("token", "");
        String uuid = call.getString("uuid", "");
        boolean localNotifEnabled = Boolean.TRUE.equals(call.getBoolean("localNotifEnabled", true));
        boolean autoMealsEnabled = Boolean.TRUE.equals(call.getBoolean("autoMealsEnabled", false));
        String prevSpec = prefs.getString("workSpecVersion", "");
        boolean specChanged = !BackgroundSyncWorker.WORK_SPEC_VERSION.equals(prevSpec);

        SharedPreferences.Editor ed = prefs.edit();
        ed.putString("token", token != null ? token : "");
        ed.putString("uuid", uuid != null ? uuid : "");
        String appLang = call.getString("lang", "ar");
        ed.putString("lang", ("fr".equals(appLang) || "en".equals(appLang)) ? appLang : "ar");
        ed.putString("diaId", call.getString("diaId", ""));
        ed.putString("ofId", call.getString("ofId", ""));
        ed.putString("nivId", call.getString("nivId", ""));
        ed.putString("wilaya", call.getString("wilaya", ""));
        ed.putString("residence", call.getString("residence", ""));
        ed.putString("onouToken", call.getString("onouToken", ""));
        ed.putString("onouBase", call.getString("onouBase", "https://gs-api.onou.dz/api"));
        ed.putBoolean("localNotifEnabled", localNotifEnabled);
        ed.putBoolean("autoMealsEnabled", autoMealsEnabled);
        String inAwDate = call.getString("antiWasteAlertDate", "");
        String curAwDate = prefs.getString("antiWasteAlertDate", "");
        if (inAwDate != null && !inAwDate.isEmpty() && inAwDate.compareTo(curAwDate) > 0) {
            ed.putString("antiWasteAlertDate", inAwDate);
        }
        Long inDefer = call.getLong("deferBookingUntilMs", 0L);
        long curDefer = prefs.getLong("deferBookingUntilMs", 0L);
        if (inDefer != null && inDefer > curDefer) {
            ed.putLong("deferBookingUntilMs", inDefer);
        }
        ed.putString("autoMealsJson", call.getString("autoMealsJson", "{}"));
        ed.putString("gradeFingerprintsJson", call.getString("gradeFingerprintsJson", "{}"));
        ed.putString("appealFingerprintsJson", call.getString("appealFingerprintsJson", "{}"));
        ed.putString("changeFingerprintsJson", call.getString("changeFingerprintsJson", "{}"));
        ed.putString("workSpecVersion", BackgroundSyncWorker.WORK_SPEC_VERSION);
        ed.apply();

        try {
            ReminderScheduler.ensureNextAutoMealAlarms(ctx.getApplicationContext());
        } catch (Exception ignored) {}

        boolean scheduled = false;
        WorkManager wm = WorkManager.getInstance(ctx);
        if (token != null && !token.isEmpty() && uuid != null && !uuid.isEmpty() && (localNotifEnabled || autoMealsEnabled)) {
            Constraints constraints = new Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build();
            PeriodicWorkRequest req = new PeriodicWorkRequest.Builder(
                BackgroundSyncWorker.class,
                60,
                TimeUnit.MINUTES,
                15,
                TimeUnit.MINUTES
            ).setConstraints(constraints).build();
            wm.enqueueUniquePeriodicWork(
                BackgroundSyncWorker.WORK_NAME,
                specChanged ? ExistingPeriodicWorkPolicy.UPDATE : ExistingPeriodicWorkPolicy.KEEP,
                req
            );
            scheduled = true;
        } else {
            wm.cancelUniqueWork(BackgroundSyncWorker.WORK_NAME);
        }

        JSObject ret = new JSObject();
        ret.put("scheduled", scheduled);
        call.resolve(ret);
    }

    @PluginMethod
    public void scheduleReminders(PluginCall call) {
        Context ctx = getContext();
        String remindersJson = call.getString("remindersJson", "[]");
        int count = ReminderScheduler.replaceAll(ctx, remindersJson);
        try {
            ReminderScheduler.ensureNextAutoMealAlarms(ctx.getApplicationContext());
        } catch (Exception ignored) {}
        boolean exactAllowed = ReminderScheduler.canScheduleExact(ctx);
        JSObject ret = new JSObject();
        ret.put("count", count);
        ret.put("exactAllowed", exactAllowed);
        call.resolve(ret);
    }

    @PluginMethod
    public void cancelReminders(PluginCall call) {
        ReminderScheduler.cancelAll(getContext());
        JSObject ret = new JSObject();
        ret.put("count", 0);
        call.resolve(ret);
    }

    @PluginMethod
    public void getReminderStatus(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();
        ret.put("count", ReminderScheduler.getActiveCount(ctx));
        ret.put("exactAllowed", ReminderScheduler.canScheduleExact(ctx));
        call.resolve(ret);
    }

    @PluginMethod
    public void consumePendingState(PluginCall call) {
        Context ctx = getContext();
        SharedPreferences prefs = ctx.getSharedPreferences(BackgroundSyncWorker.PREFS_NAME, Context.MODE_PRIVATE);
        JSObject ret = new JSObject();
        ret.put("pendingNotifsJson", prefs.getString("pendingNotifsJson", "[]"));
        ret.put("autoMealsJson", prefs.getString("autoMealsJson", "{}"));
        ret.put("antiWasteAlertDate", prefs.getString("antiWasteAlertDate", ""));
        ret.put("deferBookingUntilMs", prefs.getLong("deferBookingUntilMs", 0L));
        ret.put("onouToken", prefs.getString("onouToken", ""));
        ret.put("gradeFingerprintsJson", prefs.getString("gradeFingerprintsJson", "{}"));
        ret.put("appealFingerprintsJson", prefs.getString("appealFingerprintsJson", "{}"));
        ret.put("changeFingerprintsJson", prefs.getString("changeFingerprintsJson", "{}"));
        prefs.edit().putString("pendingNotifsJson", "[]").apply();
        call.resolve(ret);
    }

    private static final String SETTINGS_BACKUP_PREFS = "ProgressPlusUserSettings";

    @PluginMethod
    public void saveSettingsBackup(PluginCall call) {
        String json = call.getString("json", "");
        if (json != null && json.length() > 2 && json.length() < 200000) {
            getContext().getSharedPreferences(SETTINGS_BACKUP_PREFS, Context.MODE_PRIVATE)
                .edit()
                .putString("backup_v1", json)
                .apply();
        }
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void loadSettingsBackup(PluginCall call) {
        String json = getContext().getSharedPreferences(SETTINGS_BACKUP_PREFS, Context.MODE_PRIVATE)
            .getString("backup_v1", "");
        JSObject ret = new JSObject();
        ret.put("json", json != null ? json : "");
        call.resolve(ret);
    }

    @PluginMethod
    public void getBatteryOptimizationStatus(PluginCall call) {
        Context ctx = getContext();
        boolean supported = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M;
        boolean ignoring = true;
        if (supported) {
            try {
                PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
                if (pm != null) {
                    ignoring = pm.isIgnoringBatteryOptimizations(ctx.getPackageName());
                }
            } catch (Exception ignored) {}
        }
        JSObject ret = new JSObject();
        ret.put("supported", supported);
        ret.put("ignoring", ignoring);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestIgnoreBatteryOptimizations(PluginCall call) {
        Context ctx = getContext();
        boolean launched = false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            try {
                Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                intent.setData(Uri.parse("package:" + ctx.getPackageName()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(intent);
                launched = true;
            } catch (Exception e1) {
                try {
                    Intent fallback = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                    fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(fallback);
                    launched = true;
                } catch (Exception e2) {
                    try {
                        Intent appInfo = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                        appInfo.setData(Uri.parse("package:" + ctx.getPackageName()));
                        appInfo.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        ctx.startActivity(appInfo);
                        launched = true;
                    } catch (Exception ignored) {}
                }
            }
        }
        JSObject ret = new JSObject();
        ret.put("launched", launched);
        call.resolve(ret);
    }

    @PluginMethod
    public void clear(PluginCall call) {
        Context ctx = getContext();
        ReminderScheduler.cancelAll(ctx);
        ctx.getSharedPreferences(BackgroundSyncWorker.PREFS_NAME, Context.MODE_PRIVATE).edit().clear().apply();
        WorkManager wm = WorkManager.getInstance(ctx);
        wm.cancelUniqueWork(BackgroundSyncWorker.WORK_NAME);
        wm.cancelUniqueWork(BackgroundSyncWorker.AUTO_BOOK_NOW_WORK);
        wm.cancelUniqueWork(BackgroundSyncWorker.AUTO_BOOK_SLOT_WORK);
        wm.cancelUniqueWork(BackgroundSyncWorker.ANTI_WASTE_BACKUP_WORK);
        call.resolve();
    }
}
`;

fs.writeFileSync(path.join(javaPkgDir, 'BackgroundSyncPlugin.java'), pluginJava, 'utf8');

// 4. Write ReminderAlarmReceiver.java (exact heads-up notifications on progress_alerts_v3 + exact auto-booking trigger)
const alarmReceiverJava = `package dz.webetu.plus;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;

import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import androidx.work.Constraints;
import androidx.work.Data;
import androidx.work.ExistingWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.OneTimeWorkRequest;
import androidx.work.OutOfQuotaPolicy;
import androidx.work.WorkManager;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Locale;
import java.util.TimeZone;

public class ReminderAlarmReceiver extends BroadcastReceiver {
    public static final String CHANNEL_ID = "progress_alerts_v3";
    public static final String EXTRA_ID = "rem_id";
    public static final String EXTRA_TITLE = "rem_title";
    public static final String EXTRA_BODY = "rem_body";
    public static final String EXTRA_KIND = "rem_kind";
    public static final int NATIVE_ANTI_WASTE_ID = 58500;
    public static final int NATIVE_AUTO_BOOK_ID = 58600;

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        Context appCtx = context.getApplicationContext();
        int id = intent.getIntExtra(EXTRA_ID, (int) (45000 + (System.currentTimeMillis() % 10000)));
        String kind = intent.getStringExtra(EXTRA_KIND);

        // Exact-time auto-booking trigger -> enqueue expedited OneTimeWorkRequest immediately!
        if (id == NATIVE_AUTO_BOOK_ID || "auto_book".equals(kind)) {
            try {
                SharedPreferences bgPrefs = appCtx.getSharedPreferences(BackgroundSyncWorker.PREFS_NAME, Context.MODE_PRIVATE);
                if (!bgPrefs.getBoolean("autoMealsEnabled", false)) return;
                Constraints constraints = new Constraints.Builder()
                    .setRequiredNetworkType(NetworkType.CONNECTED)
                    .build();
                Data input = new Data.Builder().putString("mode", "auto_book").build();
                OneTimeWorkRequest req = new OneTimeWorkRequest.Builder(BackgroundSyncWorker.class)
                    .setConstraints(constraints)
                    .setInputData(input)
                    .setExpedited(OutOfQuotaPolicy.RUN_AS_NON_EXPEDITED_WORK_REQUEST)
                    .build();
                WorkManager.getInstance(appCtx).enqueueUniqueWork(
                    BackgroundSyncWorker.AUTO_BOOK_NOW_WORK,
                    ExistingWorkPolicy.REPLACE,
                    req
                );
            } catch (Exception ignored) {}
            return;
        }

        String title = intent.getStringExtra(EXTRA_TITLE);
        String body = intent.getStringExtra(EXTRA_BODY);
        if (title == null || title.trim().isEmpty()) return;

        SharedPreferences bgPrefs = appCtx.getSharedPreferences(BackgroundSyncWorker.PREFS_NAME, Context.MODE_PRIVATE);
        boolean isAntiWaste = (id >= 58000 && id < NATIVE_AUTO_BOOK_ID);

        if (isAntiWaste) {
            try {
                if (bgPrefs.contains("autoMealsEnabled") && !bgPrefs.getBoolean("autoMealsEnabled", true)) {
                    return;
                }
                TimeZone tz = TimeZone.getTimeZone("Africa/Algiers");
                SimpleDateFormat isoFmt = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
                isoFmt.setTimeZone(tz);
                String todayISO = isoFmt.format(Calendar.getInstance(tz).getTime());
                if (todayISO.equals(bgPrefs.getString("antiWasteAlertDate", ""))) return;

                // Record alert date + guarantee 15-minute grace window before booking executes
                bgPrefs.edit()
                    .putString("antiWasteAlertDate", todayISO)
                    .putLong("deferBookingUntilMs", System.currentTimeMillis() + 15L * 60L * 1000L)
                    .apply();
            } catch (Exception ignored) {}
        }

        // Record EVERY fired notification into in-app notifications bell
        try {
            BackgroundSyncWorker.appendPendingNotif(bgPrefs, title, body != null ? body : "");
        } catch (Exception ignored) {}

        PowerManager.WakeLock wl = null;
        try {
            PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
            if (pm != null) {
                wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "ProgressPlus:ReminderWake");
                wl.acquire(4000L);
            }
            postNotification(appCtx, id, title, body != null ? body : "");
            if (isAntiWaste) {
                try {
                    // Arm exact auto-booking trigger for 15 minutes from now!
                    ReminderScheduler.ensureNextAutoMealAlarms(appCtx);
                } catch (Exception ignored) {}
            }
        } catch (Exception ignored) {
        } finally {
            try {
                if (wl != null && wl.isHeld()) wl.release();
            } catch (Exception ignored) {}
        }
    }

    public static void postNotification(Context ctx, int id, String title, String body) {
        if (Build.VERSION.SDK_INT >= 33) {
            if (ContextCompat.checkSelfPermission(ctx, "android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
                return;
            }
        }
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel existing = nm.getNotificationChannel(CHANNEL_ID);
            if (existing == null) {
                NotificationChannel ch = new NotificationChannel(CHANNEL_ID, "تنبيهات Progress Plus", NotificationManager.IMPORTANCE_HIGH);
                ch.setDescription("تنبيهات دقيقة للحصص، الحافلات، الامتحانات، النقاط، ومنع التبذير والحجز التلقائي");
                ch.enableLights(true);
                ch.setLightColor(Color.parseColor("#10B981"));
                ch.enableVibration(true);
                ch.setVibrationPattern(new long[]{0L, 280L, 140L, 280L});
                ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                Uri soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
                if (soundUri != null) {
                    AudioAttributes attrs = new AudioAttributes.Builder()
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .setUsage(AudioAttributes.USAGE_NOTIFICATION_EVENT)
                        .build();
                    ch.setSound(soundUri, attrs);
                }
                nm.createNotificationChannel(ch);
            }
        }

        Intent openIntent = new Intent(ctx, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);
        PendingIntent pi = PendingIntent.getActivity(ctx, id, openIntent, flags);

        int iconRes = ctx.getResources().getIdentifier("ic_stat_webetu", "drawable", ctx.getPackageName());
        if (iconRes == 0) iconRes = ctx.getApplicationInfo().icon;

        NotificationCompat.Builder builder = new NotificationCompat.Builder(ctx, CHANNEL_ID)
            .setSmallIcon(iconRes)
            .setColor(Color.parseColor("#10B981"))
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setAutoCancel(true)
            .setWhen(System.currentTimeMillis())
            .setShowWhen(true)
            .setContentIntent(pi);

        nm.notify(id, builder.build());
    }
}
`;

fs.writeFileSync(path.join(javaPkgDir, 'ReminderAlarmReceiver.java'), alarmReceiverJava, 'utf8');

// 5. Write ReminderScheduler.java (exact AlarmManager + WorkManager dual-layer anti-waste & auto-booking engine)
const schedulerJava = `package dz.webetu.plus;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import androidx.work.Constraints;
import androidx.work.Data;
import androidx.work.ExistingWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.OneTimeWorkRequest;
import androidx.work.WorkManager;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.TimeZone;
import java.util.concurrent.TimeUnit;

public class ReminderScheduler {
    private static final String PREFS_NAME = "progress_plus_reminders";
    private static final String KEY_ITEMS = "items_json";
    private static final int NATIVE_ANTI_WASTE_ID = ReminderAlarmReceiver.NATIVE_ANTI_WASTE_ID;
    private static final int NATIVE_AUTO_BOOK_ID = ReminderAlarmReceiver.NATIVE_AUTO_BOOK_ID;
    private static final String[] DAYS_AR = new String[]{"الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"};
    private static final String[] DAYS_FR = new String[]{"Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"};
    private static final String[] DAYS_EN = new String[]{"Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"};

    public static boolean canScheduleExact(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            return am.canScheduleExactAlarms();
        }
        return true;
    }

    private static long computeSeed(String uuid) {
        String s = (uuid != null && !uuid.isEmpty()) ? uuid : "student";
        long h = 2166136261L;
        for (int i = 0; i < s.length(); i++) {
            h ^= (s.charAt(i) & 0xFFFF);
            h = (h * 16777619L) & 0xFFFFFFFFL;
        }
        return h;
    }

    private static String fmtMin(int mins) {
        int m = Math.max(0, Math.min(1439, mins));
        return String.format(Locale.US, "%02d:%02d", m / 60, m % 60);
    }

    private static String dayName(String lang, int idx) {
        int i = ((idx % 7) + 7) % 7;
        if ("fr".equals(lang)) return DAYS_FR[i];
        if ("en".equals(lang)) return DAYS_EN[i];
        return DAYS_AR[i];
    }

    private static void cancelSingleById(Context ctx, int id) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        PendingIntent pi = buildAlarmIntent(ctx, id, "", "", "", PendingIntent.FLAG_NO_CREATE);
        if (pi != null) {
            am.cancel(pi);
            pi.cancel();
        }
    }

    public static synchronized void ensureNextAutoMealAlarms(Context ctx) {
        try {
            SharedPreferences bgPrefs = ctx.getSharedPreferences(BackgroundSyncWorker.PREFS_NAME, Context.MODE_PRIVATE);
            WorkManager wm = WorkManager.getInstance(ctx);
            boolean enabled = bgPrefs.getBoolean("autoMealsEnabled", false);
            String uuid = bgPrefs.getString("uuid", "");
            if (!enabled || uuid == null || uuid.isEmpty()) {
                cancelSingleById(ctx, NATIVE_ANTI_WASTE_ID);
                cancelSingleById(ctx, NATIVE_AUTO_BOOK_ID);
                wm.cancelUniqueWork(BackgroundSyncWorker.ANTI_WASTE_BACKUP_WORK);
                wm.cancelUniqueWork(BackgroundSyncWorker.AUTO_BOOK_SLOT_WORK);
                return;
            }

            String rawAuto = bgPrefs.getString("autoMealsJson", "{}");
            JSONObject autoMeals = new JSONObject(rawAuto != null && !rawAuto.isEmpty() ? rawAuto : "{}");
            JSONObject plan = autoMeals.optJSONObject("plan");
            if (plan == null) return;

            int batchDays = Math.min(3, Math.max(1, autoMeals.optInt("batchDays", 3)));
            int renewThreshold = Math.min(2, Math.max(0, autoMeals.optInt("renewThreshold", 0)));
            String lastAutoDate = autoMeals.optString("lastAutoDate", "");
            String lastAwDate = bgPrefs.getString("antiWasteAlertDate", "");
            long deferUntilMs = bgPrefs.getLong("deferBookingUntilMs", 0L);
            String lang = bgPrefs.getString("lang", "ar");

            Set<String> knownDates = new HashSet<>();
            JSONArray knownArr = autoMeals.optJSONArray("knownBookedDates");
            if (knownArr != null) {
                for (int i = 0; i < knownArr.length(); i++) {
                    String dt = knownArr.optString(i, "");
                    if (!dt.isEmpty()) knownDates.add(dt);
                }
            }

            int autoBookMin = 510 + (int) (computeSeed(uuid) % 810L);
            int antiWasteMin = autoBookMin - 15;
            long now = System.currentTimeMillis();

            TimeZone tz = TimeZone.getTimeZone("Africa/Algiers");
            SimpleDateFormat isoFmt = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
            isoFmt.setTimeZone(tz);
            Calendar baseCal = Calendar.getInstance(tz);

            boolean armedAntiWaste = false;
            boolean armedAutoBook = false;

            for (int off = 0; off <= 13 && (!armedAntiWaste || !armedAutoBook); off++) {
                Calendar d = (Calendar) baseCal.clone();
                d.add(Calendar.DAY_OF_MONTH, off);
                String dayISO = isoFmt.format(d.getTime());
                if (off == 0 && dayISO.equals(lastAutoDate)) continue;

                int futureCovered = 0;
                for (String dt : knownDates) {
                    if (dt.compareTo(dayISO) > 0) futureCovered++;
                }
                if (futureCovered > renewThreshold) continue;

                List<String> targetDayNames = new ArrayList<>();
                boolean hasWeekend = false;
                for (int k = 1; k <= batchDays; k++) {
                    Calendar td = (Calendar) d.clone();
                    td.add(Calendar.DAY_OF_MONTH, k);
                    String tIso = isoFmt.format(td.getTime());
                    if (knownDates.contains(tIso)) continue;
                    int jsDay = td.get(Calendar.DAY_OF_WEEK) - 1;
                    JSONObject dayPlan = plan.optJSONObject(String.valueOf(jsDay));
                    if (dayPlan == null) continue;
                    boolean hasAny = false;
                    for (int mId = 1; mId <= 3; mId++) {
                        JSONObject slot = dayPlan.optJSONObject(String.valueOf(mId));
                        if (slot != null && slot.optBoolean("enabled", false)) {
                            hasAny = true;
                            break;
                        }
                    }
                    if (hasAny) {
                        targetDayNames.add(dayName(lang, jsDay));
                        if (jsDay == 5 || jsDay == 6) hasWeekend = true;
                    }
                }
                if (targetDayNames.isEmpty()) continue;

                Calendar awCal = (Calendar) d.clone();
                awCal.set(Calendar.HOUR_OF_DAY, antiWasteMin / 60);
                awCal.set(Calendar.MINUTE, antiWasteMin % 60);
                awCal.set(Calendar.SECOND, 0);
                awCal.set(Calendar.MILLISECOND, 0);
                long awTriggerMs = awCal.getTimeInMillis();

                Calendar bookCal = (Calendar) d.clone();
                bookCal.set(Calendar.HOUR_OF_DAY, autoBookMin / 60);
                bookCal.set(Calendar.MINUTE, autoBookMin % 60);
                bookCal.set(Calendar.SECOND, 0);
                bookCal.set(Calendar.MILLISECOND, 0);
                long bookTriggerMs = bookCal.getTimeInMillis();

                // 1. Arm Anti-Waste (exact AlarmManager + WorkManager backup with zero network constraint)
                if (!armedAntiWaste && !(off == 0 && dayISO.equals(lastAwDate))) {
                    long effectiveAwMs = awTriggerMs;
                    if (off == 0 && awTriggerMs <= now + 5000L) {
                        // Today's anti-waste time just passed and hasn't fired yet -> fire in 5s!
                        effectiveAwMs = now + 5000L;
                    }
                    if (effectiveAwMs > now + 2000L) {
                        StringBuilder daysStr = new StringBuilder();
                        String sep = "ar".equals(lang) ? "، " : ", ";
                        for (int i = 0; i < targetDayNames.size(); i++) {
                            if (i > 0) daysStr.append(sep);
                            daysStr.append(targetDayNames.get(i));
                        }
                        String batchText = batchDays == 1
                            ? ("fr".equals(lang) ? "1 jour" : ("en".equals(lang) ? "1 day" : "يوم واحد"))
                            : (batchDays == 2
                                ? ("fr".equals(lang) ? "2 jours consécutifs" : ("en".equals(lang) ? "2 consecutive days" : "يومين متتاليين"))
                                : ("fr".equals(lang) ? "3 jours consécutifs" : ("en".equals(lang) ? "3 consecutive days" : "3 أيام متتالية")));
                        int dzNowMin = baseCal.get(Calendar.HOUR_OF_DAY) * 60 + baseCal.get(Calendar.MINUTE);
                        String slotStr = (off == 0 && dzNowMin >= autoBookMin)
                            ? fmtMin(Math.min(1439, dzNowMin + 15))
                            : fmtMin(autoBookMin);
                        String title = hasWeekend
                            ? ("fr".equals(lang) ? "Rappel avant auto-réservation (dans 15 min) • Week-end"
                                : ("en".equals(lang) ? "Auto-booking reminder (in 15 min) • Weekend"
                                    : "تنبيه قبل الحجز التلقائي (بعد 15 دقيقة) • الويكند"))
                            : ("fr".equals(lang) ? "Rappel avant auto-réservation (dans 15 min)"
                                : ("en".equals(lang) ? "Auto-booking reminder (in 15 min)"
                                    : "تنبيه قبل الحجز التلقائي (بعد 15 دقيقة)"));
                        String body = "fr".equals(lang)
                            ? ("Réservation auto prévue pour " + batchText + " (" + daysStr + ") à " + slotStr + ". Désactivez-la si vous ne prenez pas vos repas 😁")
                            : ("en".equals(lang)
                                ? ("Auto-booking will reserve " + batchText + " (" + daysStr + ") at " + slotStr + ". Pause it if you won't use these meals 😁")
                                : ("سيتم الحجز التلقائي لـ " + batchText + " (" + daysStr + ") الساعة " + slotStr + "، تأكد من إلغاء الحجز التلقائي إذا لم تكن ستستفيد من الحجوزات 😁"));

                        scheduleSingle(ctx, NATIVE_ANTI_WASTE_ID, effectiveAwMs, title, body, "anti_waste");

                        // WorkManager backup (fires even if MIUI/OEM throttles AlarmManager; deduped via antiWasteAlertDate)
                        long awDelayMs = Math.max(0L, effectiveAwMs - now);
                        OneTimeWorkRequest awWork = new OneTimeWorkRequest.Builder(BackgroundSyncWorker.class)
                            .setInitialDelay(awDelayMs, TimeUnit.MILLISECONDS)
                            .setInputData(new Data.Builder().putString("mode", "anti_waste").build())
                            .build();
                        wm.enqueueUniqueWork(BackgroundSyncWorker.ANTI_WASTE_BACKUP_WORK, ExistingWorkPolicy.REPLACE, awWork);
                        armedAntiWaste = true;
                    }
                }

                // 2. Arm Exact-Time Auto-Booking (AlarmManager + WorkManager Connected backup)
                if (!armedAutoBook) {
                    long effectiveBookMs = bookTriggerMs;
                    if (off == 0) {
                        if (deferUntilMs > effectiveBookMs) {
                            effectiveBookMs = deferUntilMs;
                        }
                        if (!dayISO.equals(lastAwDate) && effectiveBookMs < now + 15L * 60L * 1000L) {
                            // Ensure 15m after anti-waste fires if anti-waste hasn't fired yet today
                            effectiveBookMs = now + 15L * 60L * 1000L + 5000L;
                        } else if (dayISO.equals(lastAwDate) && effectiveBookMs <= now + 5000L) {
                            // Anti-waste already alerted today and grace window passed -> book in 5s!
                            effectiveBookMs = now + 5000L;
                        }
                    }
                    if (effectiveBookMs > now + 2000L) {
                        scheduleSingle(ctx, NATIVE_AUTO_BOOK_ID, effectiveBookMs, "", "", "auto_book");
                        long bookDelayMs = Math.max(0L, effectiveBookMs - now);
                        Constraints netConstraints = new Constraints.Builder()
                            .setRequiredNetworkType(NetworkType.CONNECTED)
                            .build();
                        OneTimeWorkRequest bookWork = new OneTimeWorkRequest.Builder(BackgroundSyncWorker.class)
                            .setConstraints(netConstraints)
                            .setInitialDelay(bookDelayMs, TimeUnit.MILLISECONDS)
                            .setInputData(new Data.Builder().putString("mode", "auto_book").build())
                            .build();
                        wm.enqueueUniqueWork(BackgroundSyncWorker.AUTO_BOOK_SLOT_WORK, ExistingWorkPolicy.REPLACE, bookWork);
                        armedAutoBook = true;
                    }
                }
            }
        } catch (Exception ignored) {}
    }

    public static synchronized int replaceAll(Context ctx, String remindersJson) {
        cancelAll(ctx);
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        JSONArray kept = new JSONArray();
        long now = System.currentTimeMillis();
        int scheduled = 0;

        try {
            JSONArray input = new JSONArray(remindersJson != null && !remindersJson.isEmpty() ? remindersJson : "[]");
            for (int i = 0; i < input.length(); i++) {
                JSONObject item = input.optJSONObject(i);
                if (item == null) continue;
                int id = item.optInt("id", 0);
                long triggerAtMs = item.optLong("triggerAtMs", 0L);
                String title = item.optString("title", "").trim();
                String body = item.optString("body", "").trim();
                String kind = item.optString("kind", "");
                if (id <= 0 || title.isEmpty() || triggerAtMs <= now + 3000L) continue;
                if (scheduleSingle(ctx, id, triggerAtMs, title, body, kind)) {
                    kept.put(item);
                    scheduled++;
                }
            }
        } catch (Exception ignored) {}

        prefs.edit().putString(KEY_ITEMS, kept.toString()).apply();
        return scheduled;
    }

    public static synchronized void rescheduleAll(Context ctx) {
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String raw = prefs.getString(KEY_ITEMS, "[]");
        replaceAll(ctx, raw);
        ensureNextAutoMealAlarms(ctx);
    }

    public static synchronized void cancelAll(Context ctx) {
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am != null) {
            try {
                JSONArray prev = new JSONArray(prefs.getString(KEY_ITEMS, "[]"));
                for (int i = 0; i < prev.length(); i++) {
                    JSONObject item = prev.optJSONObject(i);
                    if (item == null) continue;
                    int id = item.optInt("id", 0);
                    if (id <= 0) continue;
                    cancelSingleById(ctx, id);
                }
                cancelSingleById(ctx, NATIVE_ANTI_WASTE_ID);
                cancelSingleById(ctx, NATIVE_AUTO_BOOK_ID);
            } catch (Exception ignored) {}
        }
        prefs.edit().putString(KEY_ITEMS, "[]").apply();
    }

    public static int getActiveCount(Context ctx) {
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        long now = System.currentTimeMillis();
        int count = 0;
        try {
            JSONArray arr = new JSONArray(prefs.getString(KEY_ITEMS, "[]"));
            for (int i = 0; i < arr.length(); i++) {
                JSONObject item = arr.optJSONObject(i);
                if (item != null && item.optLong("triggerAtMs", 0L) > now) count++;
            }
        } catch (Exception ignored) {}
        return count;
    }

    private static PendingIntent buildAlarmIntent(Context ctx, int id, String title, String body, String kind, int extraFlags) {
        Intent intent = new Intent(ctx, ReminderAlarmReceiver.class);
        intent.putExtra(ReminderAlarmReceiver.EXTRA_ID, id);
        intent.putExtra(ReminderAlarmReceiver.EXTRA_TITLE, title);
        intent.putExtra(ReminderAlarmReceiver.EXTRA_BODY, body);
        intent.putExtra(ReminderAlarmReceiver.EXTRA_KIND, kind != null ? kind : "");
        int flags = extraFlags | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);
        return PendingIntent.getBroadcast(ctx, id, intent, flags);
    }

    private static boolean scheduleSingle(Context ctx, int id, long triggerAtMs, String title, String body, String kind) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return false;
        PendingIntent pi = buildAlarmIntent(ctx, id, title, body, kind, PendingIntent.FLAG_UPDATE_CURRENT);
        if (pi == null) return false;

        // Exact alarm WITHOUT setAlarmClock -> NO alarm clock icon next to the battery!
        try {
            if (canScheduleExact(ctx)) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
                } else {
                    am.setExact(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
                }
                return true;
            }
        } catch (SecurityException ignored) {
        } catch (Exception ignored) {
        }

        // Fallback if exact alarms are restricted on an OEM ROM
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
            } else {
                am.set(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
            }
            return true;
        } catch (Exception ignored) {
            return false;
        }
    }
}
`;

fs.writeFileSync(path.join(javaPkgDir, 'ReminderScheduler.java'), schedulerJava, 'utf8');

// 6. Write ReminderBootReceiver.java (re-arms reminders automatically after reboot/update/time change)
const bootReceiverJava = `package dz.webetu.plus;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class ReminderBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null || intent == null) return;
        String action = intent.getAction();
        if (action == null) return;
        boolean allowed = Intent.ACTION_BOOT_COMPLETED.equals(action)
            || Intent.ACTION_LOCKED_BOOT_COMPLETED.equals(action)
            || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)
            || Intent.ACTION_TIME_CHANGED.equals(action)
            || Intent.ACTION_TIMEZONE_CHANGED.equals(action);
        if (!allowed) return;
        try {
            ReminderScheduler.rescheduleAll(context.getApplicationContext());
        } catch (Exception ignored) {}
    }
}
`;

fs.writeFileSync(path.join(javaPkgDir, 'ReminderBootReceiver.java'), bootReceiverJava, 'utf8');

// 7. Register BackgroundSyncPlugin in MainActivity.java
const mainActivityJava = `package dz.webetu.plus;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(BackgroundSyncPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
`;

fs.writeFileSync(path.join(javaPkgDir, 'MainActivity.java'), mainActivityJava, 'utf8');

// 8. Configure Android Auto Backup for non-sensitive user settings ONLY (survives uninstall & reinstall!)
const resXmlDir = path.join(androidAppDir, 'src/main/res/xml');
fs.mkdirSync(resXmlDir, { recursive: true });

const backupRulesXml = `<?xml version="1.0" encoding="utf-8"?>
<full-backup-content>
    <include domain="sharedpref" path="ProgressPlusUserSettings.xml" />
</full-backup-content>
`;

const dataExtractionRulesXml = `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
    <cloud-backup>
        <include domain="sharedpref" path="ProgressPlusUserSettings.xml" />
    </cloud-backup>
    <device-transfer>
        <include domain="sharedpref" path="ProgressPlusUserSettings.xml" />
    </device-transfer>
</data-extraction-rules>
`;

fs.writeFileSync(path.join(resXmlDir, 'backup_rules.xml'), backupRulesXml, 'utf8');
fs.writeFileSync(path.join(resXmlDir, 'data_extraction_rules.xml'), dataExtractionRulesXml, 'utf8');

const manifestPath = path.join(androidAppDir, 'src/main/AndroidManifest.xml');
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');
  if (manifest.includes('android:allowBackup="false"')) {
    manifest = manifest.replace('android:allowBackup="false"', 'android:allowBackup="true"');
  } else if (!manifest.includes('android:allowBackup=')) {
    manifest = manifest.replace('<application', '<application\n        android:allowBackup="true"');
  }
  if (!manifest.includes('android:fullBackupContent=')) {
    manifest = manifest.replace('<application', '<application\n        android:fullBackupContent="@xml/backup_rules"');
  }
  if (!manifest.includes('android:dataExtractionRules=')) {
    manifest = manifest.replace('<application', '<application\n        android:dataExtractionRules="@xml/data_extraction_rules"');
  }
  if (!manifest.includes('REQUEST_IGNORE_BATTERY_OPTIMIZATIONS')) {
    manifest = manifest.replace(
      '<application',
      '<uses-permission android:name="android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS" />\n    <application'
    );
  }
  fs.writeFileSync(manifestPath, manifest, 'utf8');
}

console.log('Injected native Android WorkManager background sync, exact-alarm scheduler, and persistent settings Auto Backup.');
