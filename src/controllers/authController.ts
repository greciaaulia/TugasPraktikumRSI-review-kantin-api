import type { Request, Response } from 'express';
import { AuthService } from '../services/authService.ts';
import { getUser } from '../middlewares/auth.ts';
import { getValidated } from '../middlewares/validate.ts';
import type { LoginInput, RegisterInput } from '../schemas/authSchema.ts';
import { logActivity, logAuthEvent } from '../services/auditService.ts';

export class AuthController {
  private authService: AuthService;

  constructor(authService: AuthService = new AuthService()) {
    this.authService = authService;
  }

  register = async (_req: Request, res: Response): Promise<void> => {
    const body = getValidated<RegisterInput>(res, 'body');
    const user = await this.authService.register(body);
    // Email tidak disimpan di audit log (data pribadi dibatasi ke IP dan user agent).
    await logActivity(user.id, 'REGISTER', 'USERS', user.id, { role: user.role });
    res.status(201).json({ status: 'success', data: { user } });
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const body = getValidated<LoginInput>(res, 'body');
    const data = await this.authService.login(body);
    await logAuthEvent(req, data.user, 'LOGIN');
    res.status(200).json({ status: 'success', data });
  };

  // Token JWT tidak disimpan server, jadi logout cukup dicatat.
  // Frontend yang menghapus token dari browser.
  logout = async (req: Request, res: Response): Promise<void> => {
    const user = getUser(req);
    await logAuthEvent(req, user, 'LOGOUT');
    res.status(200).json({ status: 'success', message: 'Logout berhasil' });
  };

  // Data diambil dari token, tidak query database.
  getMe = async (req: Request, res: Response): Promise<void> => {
    const user = getUser(req);
    res.status(200).json({ status: 'success', data: user });
  };
}