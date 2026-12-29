// Sekali jalan: masuk dengan akun Google mentor, lalu salin GOOGLE_REFRESH_TOKEN ke .env.
// Butuh GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET dari OAuth client tipe "Desktop app".
import { createServer } from 'node:http';

try {
  process.loadEnvFile('.env');
} catch {
  // .env tidak ada: pakai variabel lingkungan yang sudah diset
}
const clientId = process.env.GOOGLE_CLIENT_ID;
const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
if (!clientId || !clientSecret) {
  console.error('Isi GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET di .env terlebih dahulu.');
  process.exit(1);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', redirectUri);
  const code = url.searchParams.get('code');
  if (!code) {
    res.end('Dibatalkan. Tutup tab ini.');
    console.error(`Dibatalkan: ${url.searchParams.get('error') ?? 'tanpa kode'}`);
    server.close();
    return;
  }
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri,
    }),
  });
  const data = await response.json();
  if (!response.ok || !data.refresh_token) {
    res.end('Gagal. Lihat terminal.');
    console.error('Google menolak:', data.error_description ?? data.error ?? data);
  } else {
    res.end('Berhasil. Kembali ke terminal, tab ini boleh ditutup.');
    console.log('\nTambahkan baris ini ke .env, lalu restart backend:\n');
    console.log(`GOOGLE_REFRESH_TOKEN=${data.refresh_token}\n`);
  }
  server.close();
});

let redirectUri = '';
server.listen(0, '127.0.0.1', () => {
  redirectUri = `http://127.0.0.1:${server.address().port}`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'https://www.googleapis.com/auth/calendar.events',
    access_type: 'offline',
    // selalu minta refresh token baru
    prompt: 'consent',
  });
  console.log('Buka alamat ini di browser dan masuk dengan akun Google mentor:\n');
  console.log(`https://accounts.google.com/o/oauth2/v2/auth?${params}\n`);
});
