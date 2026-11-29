import { z } from 'zod';

// true kalau tanggalnya benar-benar ada di kalender (2026-02-30 ditolak)
function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
  );
}

const dateField = (name: string) =>
  z
    .string()
    .refine(isRealDate, `${name} harus tanggal yang valid dengan format YYYY-MM-DD`)
    .optional();

const positiveInt = (name: string) =>
  z.coerce
    .number({ invalid_type_error: `${name} harus berupa angka` })
    .int(`${name} harus bilangan bulat`)
    .positive(`${name} harus lebih dari 0`)
    .optional();

// query di GET /audit-logs
export const auditQuerySchema = z
  .object({
    page: z.coerce
      .number({ invalid_type_error: 'page harus berupa angka' })
      .int('page harus bilangan bulat')
      .min(1, 'page minimal 1')
      .default(1),
    pageSize: z.coerce
      .number({ invalid_type_error: 'pageSize harus berupa angka' })
      .int('pageSize harus bilangan bulat')
      .min(1, 'pageSize minimal 1')
      .max(100, 'pageSize maksimal 100')
      .default(20),
    action: z.string().trim().max(50, 'action maksimal 50 karakter').optional(),
    targetTable: z.string().trim().max(50, 'targetTable maksimal 50 karakter').optional(),
    targetId: positiveInt('targetId'),
    userId: positiveInt('userId'),
    from: dateField('from'),
    to: dateField('to'),
  })
  .strict({ message: 'parameter query yang tidak dikenal ditolak' })
  .superRefine((q, ctx) => {
    if (q.from && q.to && q.from > q.to) {
      ctx.addIssue({
        code: 'custom',
        path: ['from'],
        message: 'from tidak boleh lebih besar dari to',
      });
    }
  });

export type AuditQuery = z.infer<typeof auditQuerySchema>;