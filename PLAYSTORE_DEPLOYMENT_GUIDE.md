# Step-by-Step Guide: Deploy Crushzo (`dating-app`) to Google Play Store

---

## Step 1: Final Pre-Build Check (Code & Live Backend)

1. Confirm these values in `dating-app/app.json`:
   - `"name": "Crushzo"`
   - `"slug": "dating-app"` *(keep unchanged — linked to EAS `projectId`)*
   - `"package": "com.crushzo.app"`
   - `"googleServicesFile": "./google-services.json"`
   - `"usesCleartextTraffic": false`
   - Change `"Allow Dating App..."` in camera permission text to `"Allow Crushzo..."` (recommended).
2. Confirm `dating-app/google-services.json` has `"project_id": "crushzo"` and `"package_name": "com.crushzo.app"`.
3. Confirm your **live backend** (Render or AWS) is deployed and healthy (`GET /api/v1/health` returns `200 OK`) with:
   - `NODE_ENV=production`
   - `OTP_DEFAULT_DEV_CODE=` *(empty)*
   - New `serviceAccountKey.json` from Firebase project **`crushzo`**
   - `SIGHTENGINE_API_USER` and `SIGHTENGINE_API_SECRET` set
   - Latest code (chat number masking, block feature) deployed
4. Confirm the production API URL in **both** `dating-app/app.json` (`extra.apiUrl`) and `dating-app/eas.json` (`build.production.env.EXPO_PUBLIC_API_URL`) points to your live **HTTPS** URL (Render or AWS).
5. Commit and push latest code to GitHub:
   ```powershell
   cd c:\Users\PC\OneDrive\Desktop\Dating-App\dating-app
   git status
   git add .
   git commit -m "Prepare Crushzo v1.0 for Play Store"
   git push origin lavanya-s1-s3
   ```

---

## Step 2: Prepare Required Legal URLs & Graphics

### Public HTTPS Web URLs (must open in a browser without login)
1. **Privacy Policy URL:** e.g., `https://crushzo.com/privacy-policy`
   - Must disclose collected data: phone number, name, DOB, gender, location, photos, Government ID & selfie KYC, messages, calls, push tokens, and third-party services (AWS Rekognition, Cloudinary, Agora, Firebase, MSG91, Sightengine).
2. **Account Deletion Web URL:** e.g., `https://crushzo.com/delete-account`
   - Must let users request account and data deletion without opening the app.
3. **Child Safety Standards URL:** e.g., `https://crushzo.com/child-safety` *(mandatory for all dating apps)*
   - Must state zero tolerance for CSAE, how to report in-app, and a contact email.
4. **Support Email:** e.g., `support@crushzo.com`

### Graphics
1. **App Icon:** `512 × 512` PNG (32-bit, max 1 MB, no transparent background if rejected)
2. **Feature Graphic:** `1024 × 500` PNG or JPG
3. **Phone Screenshots:** **2 to 8** screenshots (PNG or JPG, 9:16 or 16:9).
   - Optional screenshot build command (allows screenshots during capture):
     ```powershell
     eas build --platform android --profile store-screenshots
     ```

---

## Step 3: Build the Production `.aab` File (EAS)

Open **PowerShell** inside `c:\Users\PC\OneDrive\Desktop\Dating-App\dating-app`:

```powershell
# 1. Install EAS CLI (skip if already installed)
npm install -g eas-cli

# 2. Log in to Expo account (owner: crushzo)
eas login

# 3. Verify TypeScript and Android JS bundle before cloud build
npx tsc --noEmit
npx expo export --platform android --output-dir .tmp-check
Remove-Item -Recurse -Force .tmp-check

# 4. Build the production Android App Bundle (.aab)
eas build --platform android --profile production
```

1. Wait 10–20 minutes until EAS finishes and displays the download link.
2. Download the **`.aab`** file to your laptop (Google Play requires `.aab`, **not** `.apk`).
3. *(Recommended)* Back up your signing key info anytime using:
   ```powershell
   eas credentials --platform android
   ```

---

## Step 4: Create & Verify Google Play Developer Account

1. Open https://play.google.com/console and sign in with your official/company Gmail.
2. Choose account type:
   - **Organization** *(recommended — requires D-U-N-S number, skips the 12-tester/14-day rule)*, OR
   - **Personal** *(requires **12 testers opted in for 14 continuous days** in Closed Testing before Production unlocks)*.
3. Pay the one-time **\$25 USD** registration fee.
4. Complete identity verification (takes 1–7 days).

---

## Step 5: Create the App in Google Play Console

1. In Play Console, click **Create app**.
2. Fill in:
   - **App name:** `Crushzo`
   - **Default language:** English (United States) or English (India)
   - **App or game:** **App**
   - **Free or paid:** **Free**
3. Check the declaration checkboxes → click **Create app**.

---

## Step 6: Fill Out the Main Store Listing

Go to **Grow → Store presence → Main store listing**:

1. **App name:** `Crushzo`
2. **Short description** *(73 / 80 characters)*:
   ```text
   Meet verified, real people for meaningful chats, calls, and connections.
   ```
3. **Full description:**
   ```text
   Welcome to Crushzo — a modern dating app built for real people and genuine connections.

   Say goodbye to fake profiles and endless guesswork. Crushzo focuses on trust, safety, and meaningful conversations so you can meet people who truly match your vibe.

   WHY CRUSHZO?

   Verified & Authentic Profiles
   • Live selfie and Government ID verification (18+ only)
   • Smart photo authenticity checks to help prevent fake, cartoon, or AI-generated profile pictures
   • Clear profile details including interests, lifestyle, profession, education, languages, and preferences

   Smart Discovery & Matching
   • Explore curated profiles based on age, distance, religion, and shared interests
   • Like, pass, and get instant mutual matches
   • See who liked you and who viewed your profile

   Safe Real-Time Chat
   • Instant messaging with typing indicators and read receipts
   • Built-in phone number masking that hides personal phone numbers in chat for your safety
   • Pre-match intro message limits so you stay in control of who fills your inbox

   In-App Voice & Video Calls
   • Talk and connect directly inside Crushzo with audio and video calling — no need to share your personal phone number

   Built for Your Privacy & Control
   • Screenshot protection across sensitive screens
   • Easy Block, Unmatch, and Report tools directly inside chats and profiles
   • Full control to deactivate or permanently delete your account anytime
   • Available in English, Telugu (తెలుగు), and Hindi (हिन्दी)

   Safety First
   Crushzo is strictly for adults aged 18 and older. We do not tolerate harassment, impersonation, underage accounts, or misleading content. Your trust and safety always come first.

   Download Crushzo today and start meeting real people near you.
   ```
4. Upload **App icon** (`512 × 512`), **Feature graphic** (`1024 × 500`), and **2–8 phone screenshots**.
5. Click **Save**.

Go to **Grow → Store presence → Store settings**:
1. **App category:** **Dating**
2. **Email address:** your public support email (e.g., `support@crushzo.com`)
3. **Website:** `https://crushzo.com`
4. Click **Save**.

---

## Step 7: Complete All Policy & App Content Declarations

Go to **Policy and programs → App content** and complete **every** item:

1. **Privacy policy:** Paste `https://crushzo.com/privacy-policy` → **Save**.
2. **App access:** Select **All or some functionality is restricted** → **Add instructions**:
   - Provide a **working demo phone number + fixed OTP** (so Google's reviewer outside India can log in without MSG91 SMS) and brief instructions for testing KYC/matching.
3. **Ads:** Select **No, my app does not contain ads** → **Save**.
4. **Content rating (IARC questionnaire):**
   - Enter your email → select **Social / Dating / Communication**.
   - Answer honestly (users interact, share location, chat, voice/video call, 18+).
   - Submit to generate rating (**18+ / Mature**).
5. **Target audience and content:**
   - Select **18 and over** **only** → **Save**.
6. **Child Safety Standards:**
   - Confirm compliance, paste your **Child Safety Standards URL**, and enter your contact email → **Save**.
7. **Data safety:**
   - Data collected & encrypted in transit: **Yes** (HTTPS / TLS).
   - Provide Account Deletion URL: paste `https://crushzo.com/delete-account`.
   - Select data types collected:
     - **Personal info:** Name, Phone number, User IDs, Other info (DOB, gender, religion, education, profession)
     - **Location:** Approximate/Precise location
     - **Messages:** Other in-app messages
     - **Photos and videos:** Photos (profile photos, KYC document & selfie)
     - **Audio:** Voice/audio during calls (if recorded/processed — select accurately)
     - **Device or other IDs:** Push notification token / device ID
   - Select purposes (App functionality, Account management, Fraud prevention & safety) → **Save**.
8. **Government apps / Financial features / Health:** Answer **No** (not applicable) → **Save**.

---

## Step 8: Upload `.aab` to Internal Testing & Verify

1. Left menu → **Test and release → Testing → Internal testing**.
2. Click **Create new release**.
3. Under **Play App Signing**, click **Continue** (let Google manage the signing key).
4. Upload your downloaded **`.aab`** file from Step 3.
5. Enter:
   - **Release name:** `1.0.0 (1)`
   - **Release notes:** `Initial release of Crushzo.`
6. Click **Next** → check for any warnings/errors → click **Save and publish**.
7. Go to **Testers** tab → add your team emails → copy the **opt-in link** → install from Play Store on a real Android phone and test:
   - OTP login & resend
   - Onboarding & KYC document + selfie camera verification
   - Photo upload (real photo accepted, AI photo rejected)
   - Swipe, like, match, profile views
   - Chat + phone number masking (`******`) + split-number masking + safety banner
   - Block / Report / Unmatch
   - Audio & video call between **2 phones**
   - Push notifications when app is closed
   - Language switch (EN/TE/HI), Settings, Deactivate / Delete account, Logout

---

## Step 9: Closed Testing *(Required for Personal Accounts Only)*

*(Skip this step if you are using a verified **Organization** account.)*

1. Go to **Test and release → Testing → Closed testing**.
2. Create a track (e.g., `Alpha`) → **Create new release** → reuse/upload the same **`.aab`**.
3. Add **at least 12 testers' Gmail addresses** (recommended: 15–20 so dropouts don't reset the timer).
4. Click **Next** → **Save and publish**.
5. Share the opt-in link with all testers. Every tester must **accept the invite, install the app, and keep it installed for 14 continuous days** (opening and using it regularly).
6. After 14 days, go to **Dashboard** → click **Apply for production** → answer Google's testing questions → wait for approval.

---

## Step 10: Release to Production

1. Go to **Test and release → Production**.
2. Click **Create new release**.
3. Select **Add from library** → choose your tested `.aab` (or upload a newer `.aab`).
4. Enter **Release name** and **Release notes**.
5. Click **Next** → **Send for review** (usually takes 1–7 days for the first dating app review).
6. Once approved, **Crushzo** goes live on the Google Play Store at:
   `https://play.google.com/store/apps/details?id=com.crushzo.app`

---

## Step 11: Publish Future Updates

1. Update `"version"` in `dating-app/app.json` (e.g., `1.0.1`). `eas.json` already has `"autoIncrement": true` for `versionCode`.
2. Commit and push your changes to GitHub.
3. Build a new `.aab`:
   ```powershell
   cd c:\Users\PC\OneDrive\Desktop\Dating-App\dating-app
   eas build --platform android --profile production
   ```
4. Upload the new `.aab` in **Play Console → Production → Create new release** → **Send for review**.
   *(Optional: automate uploads with `eas submit --platform android --profile production` after configuring a Play Console service account JSON.)*
