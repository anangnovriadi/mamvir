import { join } from 'node:path';
import { html } from '@nestjs/mail';

/** Logo resmi, disisipkan di dalam email (cid) agar tampil walau situs belum online. */
export const LOGO_ATTACHMENT = {
  cid: 'logo@mamvir.id',
  path: join(import.meta.dirname, '..', '..', 'assets', 'mamvir-logo.png'),
};

type Html = ReturnType<typeof html>;

/** Kerangka email Mamvir: logo di atas, kartu isi, dan catatan kaki. */
export function mailLayout(content: Html) {
  return html`<!doctype html>
    <html lang="id">
      <body
        style="margin:0;padding:0;background:#f4f2fb;font-family:Arial,Helvetica,sans-serif;color:#0f172a"
      >
        <table
          role="presentation"
          width="100%"
          cellpadding="0"
          cellspacing="0"
          style="background:#f4f2fb;padding:32px 16px"
        >
          <tr>
            <td align="center">
              <table
                role="presentation"
                width="100%"
                cellpadding="0"
                cellspacing="0"
                style="max-width:520px"
              >
                <tr>
                  <td align="center" style="padding-bottom:24px">
                    <img
                      src="cid:logo@mamvir.id"
                      alt="Mamvir"
                      height="32"
                      style="display:block;height:32px;width:auto;border:0"
                    />
                  </td>
                </tr>
                <tr>
                  <td
                    style="background:#ffffff;border:1px solid #e9e4f8;border-radius:12px;padding:32px"
                  >
                    ${content}
                  </td>
                </tr>
                <tr>
                  <td
                    align="center"
                    style="padding-top:20px;font-size:12px;line-height:18px;color:#64748b"
                  >
                    Mamvir - Pendampingan Skripsi Psikologi<br />
                    Email ini dikirim otomatis, mohon tidak membalas email ini.
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>`;
}
