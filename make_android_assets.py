# Runs inside GitHub Actions after "cap add android": puts the TM icon and a dark splash into the Android project.
import glob, os, shutil
from PIL import Image, ImageDraw
src = Image.open('icon-512.png').convert('RGBA')
res = 'android/app/src/main/res'
for d, s in {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}.items():
    p = f'{res}/mipmap-{d}'
    os.makedirs(p, exist_ok=True)
    im = src.resize((s, s), Image.LANCZOS)
    im.save(f'{p}/ic_launcher.png')
    m = Image.new('L', (s * 4, s * 4), 0)
    ImageDraw.Draw(m).ellipse((0, 0, s * 4 - 1, s * 4 - 1), fill=255)
    r = im.copy()
    r.putalpha(m.resize((s, s), Image.LANCZOS))
    r.save(f'{p}/ic_launcher_round.png')
shutil.rmtree(f'{res}/mipmap-anydpi-v26', ignore_errors=True)  # use the PNG icons on every Android version
bow = Image.open('icon-bow.png').convert('RGBA') if os.path.exists('icon-bow.png') else src  # bow only, no square
for f in glob.glob(f'{res}/**/splash.png', recursive=True):
    w, h = Image.open(f).size
    bg = Image.new('RGB', (w, h), (11, 13, 18))
    k = max(1, int(min(w, h) * 0.34))
    ic = bow.resize((k, k), Image.LANCZOS)
    bg.paste(ic, ((w - k) // 2, (h - k) // 2), ic)
    bg.save(f)
print('assets ok')

# ---- Notewise-style text actions: send the selected text to the phone's translation / search apps ----
# Adds a tiny native plugin (TextActions) to the generated Android project and registers it in MainActivity.
mains = glob.glob('android/app/src/main/java/**/MainActivity.java', recursive=True)
if mains:
    import re
    main = mains[0]
    pkg = re.search(r'^package\s+([\w.]+);', open(main, encoding='utf-8').read(), re.M).group(1)
    d = os.path.dirname(main)
    open(f'{d}/TextActionsPlugin.java', 'w', encoding='utf-8').write('''package %s;

import android.app.SearchManager;
import android.content.Intent;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "TextActions")
public class TextActionsPlugin extends Plugin {

    private Intent processText(String text) {
        Intent i = new Intent(Intent.ACTION_PROCESS_TEXT);
        i.setType("text/plain");
        i.putExtra(Intent.EXTRA_PROCESS_TEXT, text);
        i.putExtra(Intent.EXTRA_PROCESS_TEXT_READONLY, true);
        return i;
    }

    @PluginMethod
    public void translate(PluginCall call) {
        String text = call.getString("text", "");
        try {
            Intent g = processText(text);
            g.setPackage("com.google.android.apps.translate");
            getActivity().startActivity(g);
            call.resolve();
            return;
        } catch (Exception ignored) {
        }
        try {
            getActivity().startActivity(processText(text));
            call.resolve();
        } catch (Exception e) {
            call.reject("no_app");
        }
    }

    @PluginMethod
    public void search(PluginCall call) {
        String text = call.getString("text", "");
        try {
            Intent i = new Intent(Intent.ACTION_WEB_SEARCH);
            i.putExtra(SearchManager.QUERY, text);
            getActivity().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("no_app");
        }
    }
}
''' % pkg)
    open(main, 'w', encoding='utf-8').write('''package %s;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(TextActionsPlugin.class);
        registerPlugin(AppUpdatePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
''' % pkg)
    print('text actions plugin ok:', pkg)
else:
    print('WARNING: MainActivity.java not found, text actions plugin skipped')


# ---- In-app updater: downloads the new APK inside the app and opens the Android installer ----
if mains:
    open(f'{d}/UpdateFileProvider.java', 'w', encoding='utf-8').write('''package %s;

import androidx.core.content.FileProvider;

public class UpdateFileProvider extends FileProvider {
}
''' % pkg)
    open(f'{d}/AppUpdatePlugin.java', 'w', encoding='utf-8').write('''package %s;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

@CapacitorPlugin(name = "AppUpdate")
public class AppUpdatePlugin extends Plugin {

    private File apkFile() {
        File dir = new File(getContext().getCacheDir(), "update");
        dir.mkdirs();
        return new File(dir, "TM.apk");
    }

    @PluginMethod
    public void canInstall(PluginCall call) {
        JSObject r = new JSObject();
        r.put("allowed", Build.VERSION.SDK_INT < 26 || getContext().getPackageManager().canRequestPackageInstalls());
        call.resolve(r);
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("no_settings");
        }
    }

    @PluginMethod
    public void download(final PluginCall call) {
        final String url = call.getString("url", "");
        if (url.isEmpty()) {
            call.reject("no_url");
            return;
        }
        new Thread(new Runnable() {
            @Override
            public void run() {
                File part = new File(apkFile().getParentFile(), "TM.apk.part");
                try {
                    HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                    c.setInstanceFollowRedirects(true);
                    c.setConnectTimeout(20000);
                    c.setReadTimeout(30000);
                    c.setRequestProperty("User-Agent", "TM-updater");
                    if (c.getResponseCode() != 200) {
                        call.reject("http_" + c.getResponseCode());
                        return;
                    }
                    long total = c.getContentLengthLong();
                    long got = 0;
                    int last = -1;
                    InputStream in = c.getInputStream();
                    FileOutputStream out = new FileOutputStream(part);
                    byte[] buf = new byte[65536];
                    int n;
                    while ((n = in.read(buf)) > 0) {
                        out.write(buf, 0, n);
                        got += n;
                        if (total > 0) {
                            int pc = (int) (got * 100 / total);
                            if (pc != last) {
                                last = pc;
                                JSObject o = new JSObject();
                                o.put("percent", pc);
                                notifyListeners("progress", o);
                            }
                        }
                    }
                    out.close();
                    in.close();
                    if (total > 0 && got != total) {
                        part.delete();
                        call.reject("incomplete");
                        return;
                    }
                    File f = apkFile();
                    if (f.exists()) f.delete();
                    if (!part.renameTo(f)) {
                        call.reject("save_failed");
                        return;
                    }
                    call.resolve();
                } catch (Exception e) {
                    part.delete();
                    call.reject("download_failed");
                }
            }
        }).start();
    }

    @PluginMethod
    public void install(PluginCall call) {
        try {
            File f = apkFile();
            if (!f.exists()) {
                call.reject("no_file");
                return;
            }
            Uri u = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".updateprovider", f);
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(u, "application/vnd.android.package-archive");
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("install_failed");
        }
    }
}
''' % pkg)

    # file provider paths + manifest entries
    xmldir = 'android/app/src/main/res/xml'
    os.makedirs(xmldir, exist_ok=True)
    open(f'{xmldir}/tm_update_paths.xml', 'w', encoding='utf-8').write(
        '<?xml version="1.0" encoding="utf-8"?>\n<paths xmlns:android="http://schemas.android.com/apk/res/android">\n    <cache-path name="update" path="update/" />\n</paths>\n')
    mf = 'android/app/src/main/AndroidManifest.xml'
    m = open(mf, encoding='utf-8').read()
    if 'REQUEST_INSTALL_PACKAGES' not in m:
        m = m.replace('</manifest>', '    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n</manifest>')
    if 'updateprovider' not in m:
        prov = ('        <provider android:name=".UpdateFileProvider" android:authorities="${applicationId}.updateprovider" '
                'android:exported="false" android:grantUriPermissions="true">\n'
                '            <meta-data android:name="android.support.FILE_PROVIDER_PATHS" android:resource="@xml/tm_update_paths" />\n'
                '        </provider>\n')
        m = m.replace('</application>', prov + '    </application>')
    open(mf, 'w', encoding='utf-8').write(m)
    assert 'updateprovider' in m and 'REQUEST_INSTALL_PACKAGES' in m, 'manifest patch failed'
    print('app update plugin ok')

# ---- Put this repository's name into the app so the update button needs no typing ----
repo = os.environ.get('GITHUB_REPOSITORY', '')
if repo:
    for f in ['www/index.html', 'android/app/src/main/assets/public/index.html']:
        if os.path.exists(f):
            t = open(f, encoding='utf-8').read()
            t2 = t.replace("const UPDATE_REPO='';", "const UPDATE_REPO='%s';" % repo)
            open(f, 'w', encoding='utf-8').write(t2)
            print('update repo set in', f, '->', repo, '(changed)' if t != t2 else '(NOT FOUND)')
else:
    print('WARNING: GITHUB_REPOSITORY not set, update button will not know the repo')


# ---- Notifications: white status-bar icon (ic_stat_tm) + permission for Android 13+ ----
# Failures here must never break the APK build, so everything is guarded.
try:
    def bell_icon(n):
        k = 8
        S = n * k
        im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        c = (255, 255, 255, 255)
        u = S / 24.0
        # body: dome + flared skirt
        d.pieslice((6 * u, 4 * u, 18 * u, 16 * u), 180, 360, fill=c)
        d.polygon([(6 * u, 10 * u), (18 * u, 10 * u), (18 * u, 16.5 * u), (20 * u, 19 * u), (4 * u, 19 * u), (6 * u, 16.5 * u)], fill=c)
        d.ellipse((10 * u, 18.2 * u, 14 * u, 22.2 * u), fill=c)  # clapper
        d.ellipse((11 * u, 2.2 * u, 13 * u, 4.4 * u), fill=c)    # top knob
        return im.resize((n, n), Image.LANCZOS)
    for d_, s_ in {'mdpi': 24, 'hdpi': 36, 'xhdpi': 48, 'xxhdpi': 72, 'xxxhdpi': 96}.items():
        p = f'{res}/drawable-{d_}'
        os.makedirs(p, exist_ok=True)
        bell_icon(s_).save(f'{p}/ic_stat_tm.png')
    mf = 'android/app/src/main/AndroidManifest.xml'
    if os.path.exists(mf):
        m = open(mf, encoding='utf-8').read()
        if 'POST_NOTIFICATIONS' not in m:
            m = m.replace('</manifest>', '    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />\n</manifest>')
            open(mf, 'w', encoding='utf-8').write(m)
        print('notification icon + permission ok')
except Exception as e:
    print('WARNING: notification assets skipped:', e)
