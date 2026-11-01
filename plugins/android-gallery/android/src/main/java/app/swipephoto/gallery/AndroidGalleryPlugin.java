package app.swipephoto.gallery;

import android.Manifest;
import android.app.Activity;
import android.app.PendingIntent;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import androidx.activity.result.ActivityResult;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;

@CapacitorPlugin(name = "AndroidGallery", permissions = {
    @Permission(alias = "legacy", strings = { Manifest.permission.READ_EXTERNAL_STORAGE }),
    @Permission(alias = "images", strings = { Manifest.permission.READ_MEDIA_IMAGES }),
    @Permission(alias = "videos", strings = { Manifest.permission.READ_MEDIA_VIDEO }),
    @Permission(alias = "selected", strings = { Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED })
})
public class AndroidGalleryPlugin extends Plugin {
    private boolean deleting = false;

    @Override protected void handleOnResume() {
        super.handleOnResume();
        if (!deleting) bridge.triggerWindowJSEvent("swipephoto-gallery-resume");
    }

    @PluginMethod public void checkAccess(PluginCall call) { permissionResult(call); }

    private boolean granted(String permission) {
        return ContextCompat.checkSelfPermission(getContext(), permission) == PackageManager.PERMISSION_GRANTED;
    }

    private String access() {
        if (Build.VERSION.SDK_INT < 33) return granted(Manifest.permission.READ_EXTERNAL_STORAGE) ? "full" : "denied";
        boolean images = granted(Manifest.permission.READ_MEDIA_IMAGES);
        boolean videos = granted(Manifest.permission.READ_MEDIA_VIDEO);
        if (images && videos) return "full";
        if (images || videos || (Build.VERSION.SDK_INT >= 34 && granted(Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED))) return "limited";
        return "denied";
    }

    @PluginMethod public void requestAccess(PluginCall call) {
        if (Build.VERSION.SDK_INT < 30) { call.reject("Cette galerie native nécessite Android 11 ou plus récent."); return; }
        if ("full".equals(access())) { permissionResult(call); return; }
        String[] aliases = Build.VERSION.SDK_INT >= 34 ? new String[]{"images", "videos", "selected"}
            : Build.VERSION.SDK_INT >= 33 ? new String[]{"images", "videos"} : new String[]{"legacy"};
        requestPermissionForAliases(aliases, call, "permissionResult");
    }

    @PermissionCallback private void permissionResult(PluginCall call) {
        if (call == null) return;
        JSObject result = new JSObject(); result.put("access", access()); call.resolve(result);
    }

    @PluginMethod public void listMedia(PluginCall call) {
        if (Build.VERSION.SDK_INT < 30 || "denied".equals(access())) { call.reject("Accès à la galerie non autorisé."); return; }
        final int offset = Math.max(0, call.getInt("offset", 0));
        final int limit = Math.min(200, Math.max(1, call.getInt("limit", 200)));
        bridge.execute(() -> {
            try {
                String[] projection = { MediaStore.Files.FileColumns._ID, MediaStore.Files.FileColumns.MEDIA_TYPE,
                    MediaStore.MediaColumns.DISPLAY_NAME, MediaStore.MediaColumns.DATE_ADDED, MediaStore.MediaColumns.SIZE };
                Bundle args = new Bundle();
                args.putString(ContentResolver.QUERY_ARG_SQL_SELECTION, MediaStore.Files.FileColumns.MEDIA_TYPE + " IN (?, ?)");
                args.putStringArray(ContentResolver.QUERY_ARG_SQL_SELECTION_ARGS, new String[]{"1", "3"});
                args.putStringArray(ContentResolver.QUERY_ARG_SORT_COLUMNS, new String[]{MediaStore.MediaColumns.DATE_ADDED, MediaStore.MediaColumns._ID});
                args.putInt(ContentResolver.QUERY_ARG_SORT_DIRECTION, ContentResolver.QUERY_SORT_DIRECTION_DESCENDING);
                args.putInt(ContentResolver.QUERY_ARG_OFFSET, offset);
                args.putInt(ContentResolver.QUERY_ARG_LIMIT, limit + 1);
                JSArray items = new JSArray(); boolean hasMore = false;
                try (Cursor cursor = getContext().getContentResolver().query(MediaStore.Files.getContentUri("external"), projection, args, null)) {
                    if (cursor == null) throw new IllegalStateException("Galerie indisponible");
                    while (cursor.moveToNext()) {
                        if (items.length() == limit) { hasMore = true; break; }
                        boolean video = cursor.getInt(1) == MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO;
                        Uri base = video ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI : MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
                        JSObject item = new JSObject();
                        item.put("uri", ContentUris.withAppendedId(base, cursor.getLong(0)).toString());
                        item.put("kind", video ? "video" : "photo");
                        item.put("name", cursor.isNull(2) ? "Média" : cursor.getString(2));
                        item.put("timestamp", cursor.getLong(3) * 1000L);
                        item.put("size", cursor.getLong(4)); items.put(item);
                    }
                }
                JSObject result = new JSObject(); result.put("items", items); result.put("hasMore", hasMore); call.resolve(result);
            } catch (Exception error) { call.reject("Impossible de lire la galerie. Vérifiez les autorisations Android.", error); }
        });
    }

    private List<Uri> requestedUris(PluginCall call) throws Exception {
        JSArray values = call.getArray("uris", new JSArray());
        if (values.length() == 0 || values.length() > 500) throw new IllegalArgumentException("Lot de suppression invalide");
        LinkedHashSet<Uri> unique = new LinkedHashSet<>();
        for (int i = 0; i < values.length(); i++) {
            Uri uri = Uri.parse(values.getString(i));
            List<String> path = uri.getPathSegments();
            if (!"content".equals(uri.getScheme()) || !"media".equals(uri.getAuthority()) || path.size() != 4
                || !"external".equals(path.get(0)) || !("images".equals(path.get(1)) || "video".equals(path.get(1)))
                || !"media".equals(path.get(2))) throw new IllegalArgumentException("Référence média invalide");
            Long.parseLong(path.get(3)); unique.add(uri);
        }
        return new ArrayList<>(unique);
    }

    @PluginMethod public void deleteMedia(PluginCall call) {
        if (Build.VERSION.SDK_INT < 30) { call.reject("La confirmation de suppression nécessite Android 11 ou plus récent."); return; }
        if (deleting) { call.reject("Une suppression est déjà en cours."); return; }
        try {
            List<Uri> uris = requestedUris(call);
            // Never delete directly, including app-owned assets: always ask the system.
            PendingIntent request = MediaStore.createDeleteRequest(getContext().getContentResolver(), uris);
            Intent intent = new Intent(getContext(), DeleteConfirmationActivity.class);
            intent.putExtra("request", request); deleting = true;
            startActivityForResult(call, intent, "deletionResult");
        } catch (Exception error) { deleting = false; call.reject("Suppression impossible. Les médias restent dans la corbeille.", error); }
    }

    @ActivityCallback private void deletionResult(PluginCall call, ActivityResult activityResult) {
        deleting = false;
        if (call == null) return;
        if (activityResult.getResultCode() != Activity.RESULT_OK) {
            JSObject result = new JSObject(); result.put("cancelled", true); result.put("deletedUris", new JSArray()); call.resolve(result); return;
        }
        bridge.execute(() -> {
            JSArray deleted = new JSArray();
            try {
                for (Uri uri : requestedUris(call)) {
                    // Empty cursor alone can mean revoked read access. Require type-specific
                    // full read permission or a positive per-URI grant before verifying absence.
                    boolean fullRead = Build.VERSION.SDK_INT < 33 ? granted(Manifest.permission.READ_EXTERNAL_STORAGE)
                        : granted("video".equals(uri.getPathSegments().get(1)) ? Manifest.permission.READ_MEDIA_VIDEO : Manifest.permission.READ_MEDIA_IMAGES);
                    boolean uriGrant = getContext().checkUriPermission(uri, android.os.Process.myPid(), android.os.Process.myUid(), Intent.FLAG_GRANT_READ_URI_PERMISSION) == PackageManager.PERMISSION_GRANTED;
                    if (!fullRead && !uriGrant) continue;
                    try (Cursor cursor = getContext().getContentResolver().query(uri, new String[]{MediaStore.MediaColumns._ID}, null, null, null)) {
                        if (cursor != null && cursor.getCount() == 0) deleted.put(uri.toString());
                    } catch (Exception ignored) { /* Unknown outcome: retain item. */ }
                }
                JSObject result = new JSObject(); result.put("cancelled", false); result.put("deletedUris", deleted); call.resolve(result);
            } catch (Exception error) { call.reject("Suppression non vérifiée. Les médias restent dans la corbeille.", error); }
        });
    }
}