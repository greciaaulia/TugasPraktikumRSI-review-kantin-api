import type { Request, Response } from 'express';
import { AuditLogService } from '../services/auditLogService.ts';
import { getValidated } from '../middlewares/validate.ts';
import type { AuditQuery } from '../schemas/auditSchema.ts';
import type { IdParam } from '../schemas/stallSchema.ts';

export class AuditLogController {
  constructor(private auditLogService = new AuditLogService()) {}

  list = async (_req: Request, res: Response): Promise<void> => {
    const query = getValidated<AuditQuery>(res, 'query');
    const data = await this.auditLogService.list(query);
    res.status(200).json({ status: 'success', data });
  };

  detail = async (_req: Request, res: Response): Promise<void> => {
    const { id } = getValidated<IdParam>(res, 'params');
    const data = await this.auditLogService.detail(id);
    res.status(200).json({ status: 'success', data });
  };
}