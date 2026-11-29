import { and, count, desc, eq, gte, lt, type SQL } from 'drizzle-orm';
import { getDb } from '../db/index.ts';
import { auditLogs, users } from '../db/schema.ts';

export interface CreateAuditLogInput {
  userId: number;
  action: string;
  targetTable: string;
  targetId: number;
  metadata?: string | null;
}

export interface AuditLogFilters {
  page: number;
  pageSize: number;
  action?: string | undefined;
  targetTable?: string | undefined;
  targetId?: number | undefined;
  userId?: number | undefined;
  from?: Date | undefined; // awal hari, inklusif
  toExclusive?: Date | undefined; // awal hari berikutnya
}

// Kolom yang dikembalikan: data audit + nama dan email dari tabel USERS (lewat join)
const auditSelect = {
  id: auditLogs.id,
  userId: auditLogs.userId,
  userName: users.name,
  userEmail: users.email,
  action: auditLogs.action,
  targetTable: auditLogs.targetTable,
  targetId: auditLogs.targetId,
  metadata: auditLogs.metadata,
  createdAt: auditLogs.createdAt,
};

export class AuditRepository {
  async findAll() {
    const db = await getDb();
    return db.select().from(auditLogs).orderBy(auditLogs.id);
  }

  async create(input: CreateAuditLogInput) {
    const db = await getDb();
    const rows = await db.insert(auditLogs).output().values({
      userId: input.userId,
      action: input.action,
      targetTable: input.targetTable,
      targetId: input.targetId,
      metadata: input.metadata ?? null,
      createdAt: new Date(),
    });
    return rows[0];
  }

  // Semua filter digabung dengan AND
  private buildWhere(f: AuditLogFilters): SQL | undefined {
    const conditions: SQL[] = [];
    if (f.action) conditions.push(eq(auditLogs.action, f.action));
    if (f.targetTable) conditions.push(eq(auditLogs.targetTable, f.targetTable));
    if (f.targetId !== undefined) conditions.push(eq(auditLogs.targetId, f.targetId));
    if (f.userId !== undefined) conditions.push(eq(auditLogs.userId, f.userId));
    if (f.from) conditions.push(gte(auditLogs.createdAt, f.from));
    if (f.toExclusive) conditions.push(lt(auditLogs.createdAt, f.toExclusive));
    return conditions.length > 0 ? and(...conditions) : undefined;
  }

  async findPage(filters: AuditLogFilters) {
    const db = await getDb();
    const where = this.buildWhere(filters);
    const offset = (filters.page - 1) * filters.pageSize;

    // Pagination dilakukan di database: ORDER BY + OFFSET ... FETCH NEXT
    const rows = await db
      .select(auditSelect)
      .from(auditLogs)
      .innerJoin(users, eq(auditLogs.userId, users.id))
      .where(where)
      .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id))
      .offset(offset)
      .fetch(filters.pageSize);

    // Total dihitung dari baris yang lolos filter, bukan seluruh isi tabel
    const totals = await db.select({ total: count() }).from(auditLogs).where(where);

    return { rows, total: Number(totals[0]?.total ?? 0) };
  }

  async findById(id: number) {
    const db = await getDb();
    const rows = await db
      .select(auditSelect)
      .from(auditLogs)
      .innerJoin(users, eq(auditLogs.userId, users.id))
      .where(eq(auditLogs.id, id));
    return rows[0];
  }
}