# Game Night

Made by Shivin Anand. © 2026 Shivin Anand. All rights reserved.

Party games for one host, one TV and everyone's own phone. A static site: no server, no accounts.

1. Open the site on a laptop and choose **I'm the host**.
2. Click **Open TV window** and drag it to the TV. Keep it in the same browser as the host window.
3. Players scan the code with their phone camera and type their name.

Phones reach the host through two free public message relays (EMQX and HiveMQ). Messages are end-to-end encrypted between each phone and the host. The relays still see IP addresses and timing, and come with no uptime promise.

Fonts: Archivo and JetBrains Mono, both SIL Open Font License (licences in `fonts/`).

QR codes: qrcode-generator 1.4.4, copyright (c) 2009 Kazuhiko Arase, MIT licence (http://www.opensource.org/licenses/mit-license.php).
