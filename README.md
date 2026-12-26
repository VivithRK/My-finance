# My Finance

A private money tracker for Android, made for India. It reads your bank SMS messages, finds the payments in them and shows where your money goes. Everything stays on your phone: the app has **no internet permission**, so Android itself stops it from going online.

Current version: **2.0** · Android 8.0 or newer

## Download

| File | What it does |
| --- | --- |
| [my-finance.apk](my-finance.apk) | Full version. Finds payments in your bank messages by itself. |
| [my-finance-no-sms.apk](my-finance-no-sms.apk) | Does not ask for SMS access. You share or paste messages, load an SMS backup, import a statement, or add payments by hand. |

Open the APK on your phone and allow installing from that source when Android asks. Both versions use the same app ID, so only one can be installed at a time.

## Features

**Recording payments**
- Reads debit, credit, card, UPI and bill messages from Indian banks, and skips OTPs, offers and failed payments
- Sorts payments into categories, with your own categories and rules
- Imports bank statements (`.csv`) and SMS backups (`.xml`), skipping payments already in the app
- Manual entry with a built-in calculator, tags, foreign currencies and repeating payments
- Splits a payment over several categories or with friends, and attaches receipt photos

**Understanding your money**
- Monthly dial or calendar view, trends and category breakdowns
- Answers typed questions such as "food last month", entirely on the phone
- Reports you can print or save as PDF, and CSV export for Excel

**Planning**
- Budgets, savings goals, bills, loans, and money owed between friends
- Accounts, investments and assets
- Bill reminders at 9 am, the day before and on the due date
- Home screen widget

**Privacy and safety**
- App lock with your fingerprint or phone PIN, which also blocks screenshots
- One tap to hide all amounts
- Manual backups, plus automatic backups to a folder you choose

Backup and CSV files are **not encrypted**, and backups do not include receipt photos. Keep them somewhere safe.

## Permissions

| Permission | Why |
| --- | --- |
| `READ_SMS` | Finds payments in bank messages (full version only) |
| `POST_NOTIFICATIONS` | Shows bill reminders |
| `RECEIVE_BOOT_COMPLETED` | Sets reminders again after a restart |

## Project layout

```
app/AndroidManifest.xml   Permissions and app components
app/assets/               The app itself: HTML, CSS and plain JavaScript
  app.js                  Screens, storage and calculations
  parser.js               Turns bank messages into transactions
app/src/in/khata/money/   Android code: WebView, SMS, files, lock, reminders, widget
app/res/                  Icons, colours and widget layout
test/                     Parser, speed and interface tests
assets.py                 Regenerates fonts.css and icons.js
icon.html                 Source drawing for the app icon
build.sh                  Builds and signs both APKs
```

## Build

`build.sh` runs on Ubuntu (WSL should work on Windows) and needs a JDK that can still compile for Java 8, plus:

```bash
sudo apt install aapt dalvik-exchange zipalign apksigner libandroid-23-java
```

Choose a signing password, then build with a version code and version name:

```bash
echo 'KEY_PASS=choose-a-password' > signing.env
./build.sh 2 2.0
```

The APKs are written to `out/my-finance-full.apk` and `out/my-finance-nosms.apk`.

If there is no `khata.keystore`, the script creates one. The keystore and `signing.env` are ignored by git and must stay private. Back them up: Android only installs an update over an existing app if it is signed with the same key. An APK you build with your own key will not install over the ones in this repository.

## Test

```bash
node test/parser.test.js   # Bank message samples
node test/speed.js         # Speed with 20,000 messages
```

`test/ui.py` drives the interface with [Playwright for Python](https://playwright.dev/python/). Change the `file:///` path in it to where your copy of `app/assets/index.html` is before running it.

## License

[MIT](LICENSE). The bundled Manrope font (SIL Open Font License) and Lucide icons (ISC License) keep their own licenses.
