import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { storageConfig } from '../config/storage.config.js';
import { documentExtension } from './document-rules.js';

/** Simpan dan baca isi file di disk. Nama file di disk acak, tidak memakai input user. */
@Injectable()
export class DocumentStorage {
  constructor(
    @Inject(storageConfig.KEY)
    private readonly config: ConfigType<typeof storageConfig>,
  ) {}

  async save(content: Buffer, originalName: string) {
    await mkdir(this.config.uploadDir, { recursive: true });
    const storedName = `${randomUUID()}${documentExtension(originalName)}`;
    await writeFile(join(this.config.uploadDir, storedName), content);
    return storedName;
  }

  read(storedName: string) {
    return createReadStream(join(this.config.uploadDir, storedName));
  }

  async remove(storedName: string) {
    await rm(join(this.config.uploadDir, storedName), { force: true });
  }
}
