import { RoleName } from '../../roles/role-name.enum.js';
import { DocumentSource } from '../document-source.enum.js';
import type { Document } from '../document.entity.js';

/** Ringkas, untuk lampiran di diskusi dan detail pesanan. */
export class DocumentFileDto {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  /** File hasil yang belum bisa dibuka user karena Pembayaran Akhir belum diterima. */
  locked: boolean;
  /** Isi file sudah dihapus otomatis karena masa simpan berakhir. */
  deleted: boolean;
  /** Kapan isi file dihapus otomatis; null untuk file hasil yang masih terkunci. */
  expiresAt: string | null;

  static from(document: Document, locked = false): DocumentFileDto {
    return {
      id: document.id,
      name: document.originalName,
      mimeType: document.mimeType,
      size: document.size,
      locked,
      deleted: !!document.fileDeletedAt,
      expiresAt: document.expiresAt?.toISOString() ?? null,
    };
  }
}

/** Lengkap, untuk menu Dokumen. */
export class DocumentResponseDto extends DocumentFileDto {
  source: DocumentSource;
  uploader: { id: string; name: string; role: RoleName };
  order: { id: string; code: string; serviceName: string };
  createdAt: string;

  static override from(
    document: Document,
    locked = false,
  ): DocumentResponseDto {
    return {
      id: document.id,
      name: document.originalName,
      mimeType: document.mimeType,
      size: document.size,
      locked,
      deleted: !!document.fileDeletedAt,
      expiresAt: document.expiresAt?.toISOString() ?? null,
      source: document.source,
      uploader: {
        id: document.uploader.id,
        name: document.uploader.name,
        role: document.uploader.role.name,
      },
      order: {
        id: document.order.id,
        code: document.order.code,
        serviceName: document.order.service.name,
      },
      createdAt: document.createdAt.toISOString(),
    };
  }
}
