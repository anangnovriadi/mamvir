import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { DocumentSource } from '../document-source.enum.js';

export class UploadDocumentDto {
  @IsIn(
    [
      DocumentSource.OrderAttachment,
      DocumentSource.Discussion,
      DocumentSource.Deliverable,
    ],
    { message: 'Sumber file tidak valid' },
  )
  source:
    | DocumentSource.OrderAttachment
    | DocumentSource.Discussion
    | DocumentSource.Deliverable;

  /** Pesan yang dikirim bersama file di diskusi (opsional). */
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(5000, { message: 'Pesan maksimal 5000 karakter' })
  body?: string;
}
