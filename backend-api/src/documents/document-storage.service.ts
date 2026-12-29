import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { StorageDisk } from '@nestjs/storage';
import { documentExtension } from './document-rules.js';

/**
 * Simpan dan baca isi file di disk dokumen (R2 di server, folder lokal saat development).
 * Nama file acak, tidak memakai input user.
 */
@Injectable()
export class DocumentStorage {
  constructor(private readonly disk: StorageDisk) {}

  async save(content: Buffer, originalName: string, contentType: string) {
    const storedName = `${randomUUID()}${documentExtension(originalName)}`;
    await this.disk.put(storedName, content, { contentType });
    return storedName;
  }

  async read(storedName: string) {
    return (await this.disk.get(storedName)).body;
  }

  async remove(storedNames: string | string[]) {
    await this.disk.delete(storedNames);
  }
}
