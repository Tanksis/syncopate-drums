# Try the build on a phone

Use a private home Wi-Fi network with the phone and computer connected to it. This preview has its own Library. Start with the built-in rhythms and a disposable copy. For your own exercises, export a backup from the live app first and import a copy into the preview. Keep the original backup.

The app uses `crypto.randomUUID()` for new exercise IDs. Use HTTPS for the phone, even on the local network. Keep certificates outside the checkout. No public tunnel or port forwarding is needed.

## Prepare a local certificate

Use [mkcert](https://github.com/FiloSottile/mkcert) on the computer. In PowerShell, run `ipconfig` and find the Wi-Fi adapter's IPv4 address. Replace the example address below. Use the same PowerShell session for all steps.

```powershell
$env:PHONE_IP = '192.168.1.42'
$env:CAROOT = Join-Path $env:TEMP 'syncopate-phone-ca'
New-Item -ItemType Directory -Force -Path $env:CAROOT | Out-Null
mkcert -cert-file "$env:CAROOT/phone.pem" -key-file "$env:CAROOT/phone-key.pem" $env:PHONE_IP
Copy-Item "$env:CAROOT/rootCA.pem" "$env:CAROOT/Syncopate-test.crt"
```

Transfer **only Syncopate-test.crt** directly to your test phone. Keep both private keys on the computer. Install the certificate as a trusted CA for this test. On iPhone, install the downloaded profile in Settings and enable it under General → About → Certificate Trust Settings. On Android, look in Settings for “Install a certificate” and choose CA certificate. Remove this test CA from the phone after the session.

## Serve the production build

From the Darbuka checkout with dependencies installed, run the following in PowerShell.

```powershell
npm run build
node --input-type=module -e "import {preview} from 'vite'; import {readFileSync} from 'node:fs'; const {PHONE_IP:host,CAROOT:dir}=process.env; const https={key:readFileSync(dir+'/phone-key.pem'),cert:readFileSync(dir+'/phone.pem')}; (await preview({preview:{host,port:5443,strictPort:true,https}})).printUrls()"
```

Open `https://192.168.1.42:5443/syncopate-drums/` with your address in place of the example. If a certificate warning appears, check the address and certificate trust before continuing. Allow access on the private network only. If the computer changes IP address, issue a new certificate for it.

Open **Help → Guide → Practice → Darbuka** and try the lesson. Record the phone, OS and browser version with [the listening and rotation checks](../.scratch/darbuka/issues/09-owner-checks.md). Press Ctrl+C on the computer to stop the preview. Export anything you want to keep before changing the address or clearing site data.
