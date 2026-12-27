import { RoleName } from '../../roles/role-name.enum.js';
import { DocumentSource } from '../document-source.enum.js';
import type { Document } from '../document.entity.js';

/** Ringkas, untuk lampiran di diskusi dan detail pesanan. */
export class DocumentFileDto {
  id: string;
  name: string;
  mimeType: string;
  size: number;

  static from(document: Document): DocumentFileDto {
    return {
      id: document.id,
      name: document.originalName,
      mimeType: document.mimeType,
      size: document.size,
    };
  }
}

/** Lengkap, untuk menu Dokumen (admin). */
export class DocumentResponseDto extends DocumentFileDto {
  source: DocumentSource;
  uploader: { id: string; name: string; role: RoleName };
  order: { id: string; code: string; serviceName: string };
  createdAt: string;

  static override from(document: Document): DocumentResponseDto {
    return {
      id: document.id,
      name: document.originalName,
      mimeType: document.mimeType,
      size: document.size,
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
