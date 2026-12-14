# PocketRate

[Open the verifier](https://pocketrate-sol.victoriousrose7.chatgpt.site/) · Long Tail 2026

[Download the installable test APK](https://github.com/harizkhairi/pocketrate-sol/raw/refs/heads/main/PocketRate.apk) · [Complete Android Studio project](Android-source.zip)

A merchant enters a local amount and signs a short-lived quote. The customer scans a QR on a second device. The browser checks the signature and expiry without asking for a wallet. The signature proves control of a key. Compare the address to a known seller. This is a quote, never a payment or a guarantee of price.

## Verify a real example in a browser

The original sample is an expired test message signed on a local Android emulator. Verify it, then try the edited amount. The second sample retains the original signature. Only the original passes. Paste a known public address to compare it with the signer. The browser does these checks locally.

Android 1.1 keeps up to five quotes in memory, clears them on disconnect and lets the seller reopen a signed QR without restarting the clock. The app attempts a refresh after four minutes and refuses to sign with a price older than five minutes. It can use a still-fresh rate when refresh fails.

## Try it

Install the Android debug APK on a test phone or emulator with [Solana Mobile Fake Wallet](https://github.com/solana-mobile/mobile-wallet-adapter/releases) v1. Use only the test wallet on devnet. Enter the local amount, choose a currency and connect. Review the app identity, then use **Sign quote**. Scan the QR or share the signed link. It expires 120 seconds after the sign request. No funds move. The public address and the quoted price are visible to anyone receiving the link.

## How CoinGecko API is used

[Powered by CoinGecko API](https://www.coingecko.com/en/api). The simple price endpoint supplies SOL in MYR, USD, EUR, GBP, JPY and SGD with the last update timestamp. A small Worker serves /rates. The hosted upstream returned HTTP 403 during testing, so the client retries the free public endpoint directly, without credentials. No key exists in the APK or server. The app rejects updates older than five minutes and fails closed without a fresh rate. The local amount is divided by the rate and rounded half up to nine decimal places.

## How Solana Mobile is used

Scaffolded with `npx solana-mobile@latest create pocketrate --template gh:solana-mobile/templates/mobile/kotlin-compose-minimal`. Kotlin Compose and Seeker Connect use Mobile Wallet Adapter on Solana devnet. The app signs a UTF-8 message containing the currency, price, rate, SOL amount, rate timestamp, issue time and quote ID. The device generates a QR and uses Android’s share sheet. The hosted verifier reads the URL fragment locally and verifies Ed25519 in Web Crypto. It does not look up wallets or submit a transaction.

## Rebuild

Unzip `Android-source.zip` into a fresh folder and open that folder in Android Studio. Install JDK 21, Android SDK platform 37.0 and build tools 36/37, set ANDROID_HOME and JAVA_HOME, then run `gradlew.bat :app:assembleDebug` on Windows or `sh gradlew :app:assembleDebug` on Unix. The APK is in app/build/outputs/apk/debug. The top-level Kotlin files are identical to the corresponding files in the project for convenient review. No .env values are needed. The service is deployed as a Worker ES module from `verifier.mjs`. To use your own domain, change HOST and DappIdentity, then replace the app signing certificate fingerprint in the Worker’s asset links route. Local rebuilds use a different debug certificate.

## Verification

Tested on an Android 13 x86_64 emulator with the official v1 Fake Wallet. The release test checked domain identity, connect, message signing and QR decoding, then verified the captured signature, an expiry check and rejection of a modified quote. The video shows the emulator. Physical Seeker hardware has not been tested. The APK is a debug build for judging. SHA-256 `a72fb89fea912f5e05217ce78f52c8b0e9a8a8945001154c3a42366866e63c3a`.

## Screenshots

<img alt="start" src="start.png" width="300">

<img alt="link" src="link.png" width="300">

<img alt="sign" src="sign.png" width="300">

<img alt="qr" src="qr.png" width="300">

Built for this hackathon with Codex assistance.
