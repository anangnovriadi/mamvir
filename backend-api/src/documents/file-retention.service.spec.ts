import { Test } from '@nestjs/testing';
import { getDataSourceToken, getRepositoryToken } from '@nestjs/typeorm';
import { DocumentStorage } from './document-storage.service.js';
import { Document } from './document.entity.js';
import { FileRetentionService } from './file-retention.service.js';

const now = new Date('2027-07-01T00:00:00Z');

describe('FileRetentionService', () => {
  let service: FileRetentionService;
  const documents = { find: vi.fn(), update: vi.fn() };
  const storage = { remove: vi.fn() };
  const dataSource = { query: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        FileRetentionService,
        { provide: getRepositoryToken(Document), useValue: documents },
        { provide: DocumentStorage, useValue: storage },
        { provide: getDataSourceToken(), useValue: dataSource },
      ],
    }).compile();
    service = moduleRef.get(FileRetentionService);
  });

  it('menghapus file yang masa simpannya berakhir dari penyimpanan, lalu menandainya', async () => {
    documents.find
      .mockResolvedValueOnce([
        { id: 'd-1', storedName: 'a.pdf' },
        { id: 'd-2', storedName: 'b.docx' },
      ])
      .mockResolvedValueOnce([]);
    await expect(service.run(now)).resolves.toBe(2);
    expect(storage.remove).toHaveBeenCalledWith(['a.pdf', 'b.docx']);
    expect(documents.update).toHaveBeenCalledWith(
      expect.objectContaining({ id: expect.anything() }),
      { fileDeletedAt: now },
    );
  });

  it('memulai hitung mundur file hasil yang terlewat sebelum menghapus', async () => {
    documents.find.mockResolvedValueOnce([]);
    await service.run(now);
    expect(dataSource.query).toHaveBeenCalledWith(
      expect.stringContaining('SET d.expires_at'),
      expect.arrayContaining([now, 30, 'deliverable']),
    );
  });

  it('penyimpanan gagal: file tidak ditandai dihapus, dicoba lagi besok', async () => {
    vi.spyOn(
      (service as unknown as { logger: { error: () => void } }).logger,
      'error',
    ).mockImplementation(() => undefined);
    documents.find.mockResolvedValueOnce([{ id: 'd-1', storedName: 'a.pdf' }]);
    storage.remove.mockRejectedValueOnce(new Error('R2 down'));
    await expect(service.run(now)).resolves.toBe(0);
    expect(documents.update).not.toHaveBeenCalled();
  });

  it('tanda dihapus tidak tersimpan: berhenti, tidak berputar terus', async () => {
    documents.find.mockResolvedValue([{ id: 'd-1', storedName: 'a.pdf' }]);
    await expect(service.run(now)).resolves.toBe(1);
    expect(documents.find).toHaveBeenCalledTimes(2);
  });
});
