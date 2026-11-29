import { Router } from 'express';
import { AuditLogController } from '../controllers/auditLogController.ts';
import { validate } from '../middlewares/validate.ts';
import { auditQuerySchema } from '../schemas/auditSchema.ts';
import { idParamSchema } from '../schemas/stallSchema.ts';

const auditLogRouter = Router();
const auditLogController = new AuditLogController();

auditLogRouter.get('/', validate(auditQuerySchema, 'query'), auditLogController.list);
auditLogRouter.get('/:id', validate(idParamSchema, 'params'), auditLogController.detail);

export { auditLogRouter };