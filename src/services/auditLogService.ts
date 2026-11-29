import { AuditRepository } from '../repositories/auditRepository.ts';
import { NotFoundError } from '../errors/NotFoundError.ts';
import type { AuditQuery } from '../schemas/auditSchema.ts';

// metadata disimpan sebagai teks JSON. Catatan lama yang bukan JSON dikembalikan apa adanya.
function parseMetadata(raw: string | null): unknown {
  if (raw === null) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

function toDto<T extends { metadata: string | null }>(row: T) {
  return { ...row, metadata: parseMetadata(row.metadata) };
}

export class AuditLogService {
  constructor(private auditRepository = new AuditRepository()) {}

  async list(query: AuditQuery) {
    // Batas awal hari (inklusif) dan batas akhir hari (inklusif, dalam UTC)
    const from = query.from ? new Date(`${query.from}T00:00:00.000Z`) : undefined;
    let toExclusive: Date | undefined;
    if (query.to) {
      toExclusive = new Date(`${query.to}T00:00:00.000Z`);
      toExclusive.setUTCDate(toExclusive.getUTCDate() + 1);
    }

    const { rows, total } = await this.auditRepository.findPage({
      page: query.page,
      pageSize: query.pageSize,
      action: query.action,
      targetTable: query.targetTable,
      targetId: query.targetId,
      userId: query.userId,
      from,
      toExclusive,
    });

    return {
      items: rows.map(toDto),
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.ceil(total / query.pageSize),
      },
    };
  }

  async detail(id: number) {
    const row = await this.auditRepository.findById(id);
    if (!row) throw new NotFoundError('Catatan audit tidak ditemukan');
    return toDto(row);
  }
}