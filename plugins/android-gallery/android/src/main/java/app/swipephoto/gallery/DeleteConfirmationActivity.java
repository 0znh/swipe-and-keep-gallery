package app.swipephoto.gallery;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.Intent;
import android.os.Bundle;

/** A non-exported trampoline lets Capacitor's Intent callback launch an IntentSender. */
public class DeleteConfirmationActivity extends Activity {
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        if (state != null) return; // Android restores the pending system dialog.
        PendingIntent request = getIntent().getParcelableExtra("request");
        if (request == null) { finishCancelled(); return; }
        try {
            startIntentSenderForResult(request.getIntentSender(), 71, null, 0, 0, 0);
        } catch (Exception error) { finishCancelled(); }
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == 71) { setResult(resultCode); finish(); }
    }

    private void finishCancelled() { setResult(RESULT_CANCELED); finish(); }
}