import type { Request } from 'express';
import { AuditRepository } from '../repositories/auditRepository.ts';

const auditRepository = new AuditRepository();

// Mencatat aktivitas ke tabel AUDIT_LOGS.
// Kalau gagal, cukup tulis ke console supaya operasi utamanya tidak ikut gagal.
export async function logActivity(
  userId: number,
  action: string,
  targetTable: string,
  targetId: number,
  metadata?: string | Record<string, unknown>,
): Promise<void> {
  try {
    await auditRepository.create({
      userId,
      action,
      targetTable,
      targetId,
      metadata:
        metadata === undefined
          ? null
          : typeof metadata === 'string'
            ? metadata
            : JSON.stringify(metadata),
    });
  } catch (error) {
    console.error('Gagal mencatat audit log:', error);
  }
}

// Mencatat LOGIN atau LOGOUT lengkap dengan role, IP, dan browser.
// Tidak pernah melempar error, jadi login/logout tetap berhasil walau pencatatan gagal.
export async function logAuthEvent(
  req: Request,
  user: { id: number; role: string },
  action: 'LOGIN' | 'LOGOUT',
  result: 'success' | 'failed' = 'success',
): Promise<void> {
  try {
    await logActivity(user.id, action, 'USERS', user.id, {
      role: user.role,
      ip_address: req.ip ?? null,
      user_agent: req.get('user-agent') ?? null,
      result,
    });
  } catch (error) {
    console.error('Gagal menyiapkan audit auth:', error);
  }
}