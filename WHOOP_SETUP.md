# WHOOP OAuth Setup

Complete these steps to enable WHOOP integration in App X.

## 1. Register the App on WHOOP Developer Portal

1. Go to [WHOOP Developer Portal](https://developer-dashboard.whoop.com/)
2. Sign in or create an account
3. Create a new application (or use an existing one)
4. Configure the following:

### App Settings

| Field | Value |
|-------|-------|
| **Privacy Policy URL** | `https://appx-app.vercel.app/privacy.html` |
| **Redirect URL** | `https://appx-app.vercel.app/auth/whoop/callback` |

> For native iOS/Android, you may also add a custom scheme redirect (e.g. `appx://auth/whoop/callback`) if your app handles deep links.

5. After creation, note your **Client ID** and **Client Secret**

## 2. Configure Supabase Secrets

Add these environment variables to your Supabase project (Project Settings → Edge Functions → Secrets):

```
WHOOP_CLIENT_ID=your_client_id_from_step_1
WHOOP_CLIENT_SECRET=your_client_secret_from_step_1
WHOOP_REDIRECT_URI=https://appx-app.vercel.app/auth/whoop/callback
```

Also set (for post-OAuth redirect):

```
APP_URL=https://appx-app.vercel.app
```

## 3. Verify Database Tables

Ensure these tables exist (run the migration if needed):

- `device_connections` – stores OAuth tokens
- `wearable_syncs` – stores synced WHOOP data

See `app/sql/migration_wearable_tables.sql` or `app/sql/schema.sql`.

## 4. Test the Flow

1. Deploy the app and Edge Functions
2. Open Settings → Wearable Connections
3. Click **+ Connect** next to WHOOP 4.0
4. Complete authorization on WHOOP
5. You should be redirected to Settings with "WHOOP connected"
6. Click **Sync** to pull sleep, recovery, strain, HR, HRV data
7. Verify data appears on the Home screen (body score, recovery metrics)
