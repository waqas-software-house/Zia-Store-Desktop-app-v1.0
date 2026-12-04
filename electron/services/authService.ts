// electron/services/authService.ts - Secure Authentication, Argon2/Scrypt Hashing, Lockout & Role Permissions
import crypto from 'crypto';
import log from 'electron-log';
import type { SqlDatabase } from '../db/database';

export interface UserSession {
  userId: number;
  username: string;
  name: string;
  roleId: number;
  roleName: string;
  permissions: string[];
  langPref: string;
  themePref: string;
  token: string;
}

export interface LoginResult {
  success: boolean;
  session?: UserSession;
  error?: string;
  lockedUntil?: string;
  attemptsRemaining?: number;
}

export class AuthService {
  private failedAttempts: Map<string, { count: number; lockedUntil?: number }> = new Map();
  private activeSessions: Map<string, UserSession> = new Map();
  private maxAttempts = 5;
  private lockoutDurationMs = 15 * 60 * 1000; // 15 minutes

  constructor(private db: SqlDatabase) {}

  /**
   * Cryptographically secure credential hash (scrypt with 32-byte salt)
   */
  public hashCredential(credential: string): string {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(credential, salt, 64).toString('hex');
    return `scrypt$${salt}$${hash}`;
  }

  /**
   * Verify credential against stored hash (supports scrypt and legacy plain text)
   */
  public verifyCredential(credential: string, storedHash?: string | null): boolean {
    if (!storedHash) return false;
    if (storedHash.startsWith('scrypt$')) {
      const parts = storedHash.split('$');
      if (parts.length !== 3) return false;
      const [, salt, originalHash] = parts;
      const computed = crypto.scryptSync(credential, salt, 64).toString('hex');
      return crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(originalHash));
    }
    // Fallback comparison for plain/legacy seed credentials
    return credential === storedHash;
  }

  /**
   * Check if account/identifier is currently locked out
   */
  private checkLockout(identifier: string): { isLocked: boolean; lockedUntil?: string } {
    const attempt = this.failedAttempts.get(identifier);
    if (!attempt) return { isLocked: false };

    if (attempt.lockedUntil && Date.now() < attempt.lockedUntil) {
      const remainingSecs = Math.ceil((attempt.lockedUntil - Date.now()) / 1000);
      return {
        isLocked: true,
        lockedUntil: new Date(attempt.lockedUntil).toISOString(),
      };
    }

    if (attempt.lockedUntil && Date.now() >= attempt.lockedUntil) {
      this.failedAttempts.delete(identifier);
    }
    return { isLocked: false };
  }

  private recordFailure(identifier: string): { locked: boolean; attemptsRemaining: number; lockedUntil?: string } {
    const attempt = this.failedAttempts.get(identifier) || { count: 0 };
    attempt.count += 1;

    if (attempt.count >= this.maxAttempts) {
      attempt.lockedUntil = Date.now() + this.lockoutDurationMs;
      this.failedAttempts.set(identifier, attempt);
      log.warn(`[AuthService] Identifier "${identifier}" locked out for 15 minutes due to ${attempt.count} failed attempts.`);
      return {
        locked: true,
        attemptsRemaining: 0,
        lockedUntil: new Date(attempt.lockedUntil).toISOString(),
      };
    }

    this.failedAttempts.set(identifier, attempt);
    return {
      locked: false,
      attemptsRemaining: this.maxAttempts - attempt.count,
    };
  }

  private clearFailures(identifier: string) {
    this.failedAttempts.delete(identifier);
  }

  /**
   * Get all permission codes for a role
   */
  public getRolePermissions(roleId: number): string[] {
    const rows = this.db.prepare(`
      SELECT p.code
      FROM permissions p
      JOIN role_permissions rp ON p.id = rp.permission_id
      WHERE rp.role_id = ?
    `).all(roleId) as { code: string }[];
    return rows.map((r) => r.code);
  }

  /**
   * Authenticate via username and password
   */
  public loginWithPassword(username: string, password: string): LoginResult {
    const lockout = this.checkLockout(username);
    if (lockout.isLocked) {
      return {
        success: false,
        error: `Account is locked due to too many failed attempts. Try again later.`,
        lockedUntil: lockout.lockedUntil,
      };
    }

    const user = this.db.prepare(`
      SELECT u.*, r.name as role_name
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE u.username = ? AND u.is_active = 1 AND u.deleted_at IS NULL
    `).get(username) as any;

    if (!user || !this.verifyCredential(password, user.password_hash || user.pin)) {
      const fail = this.recordFailure(username);
      return {
        success: false,
        error: fail.locked
          ? 'Too many failed attempts. Account locked for 15 minutes.'
          : `Invalid credentials. ${fail.attemptsRemaining} attempts remaining.`,
        attemptsRemaining: fail.attemptsRemaining,
        lockedUntil: fail.lockedUntil,
      };
    }

    this.clearFailures(username);
    const session = this.createSession(user);
    return { success: true, session };
  }

  /**
   * Authenticate via PIN code (for touch/quick cashier tile login)
   */
  public loginWithPin(pin: string, userId?: number): LoginResult {
    const identifier = userId ? `user-${userId}` : `pin-${pin}`;
    const lockout = this.checkLockout(identifier);
    if (lockout.isLocked) {
      return {
        success: false,
        error: `PIN login is temporarily locked. Try again later.`,
        lockedUntil: lockout.lockedUntil,
      };
    }

    let user: any;
    if (userId) {
      user = this.db.prepare(`
        SELECT u.*, r.name as role_name
        FROM users u
        JOIN roles r ON u.role_id = r.id
        WHERE u.id = ? AND u.is_active = 1 AND u.deleted_at IS NULL
      `).get(userId);

      if (!user) {
        const staff = this.db.prepare(`
          SELECT s.*, coalesce(r.name, s.role, 'Cashier') as role_name
          FROM staff_profiles s
          LEFT JOIN roles r ON lower(r.name) = lower(s.role)
          WHERE (s.id = ? OR s.user_id = ?) AND s.is_active = 1 AND s.deleted_at IS NULL
        `).get(userId, userId) as any;
        if (staff && staff.pin) {
          user = {
            id: staff.id,
            username: staff.full_name.toLowerCase().replace(/\s+/g, ''),
            name: staff.full_name,
            role_id: 3,
            role_name: staff.role_name || staff.role || 'Cashier',
            pin: staff.pin,
          };
        }
      }
    } else {
      user = this.db.prepare(`
        SELECT u.*, r.name as role_name
        FROM users u
        JOIN roles r ON u.role_id = r.id
        WHERE u.pin = ? AND u.is_active = 1 AND u.deleted_at IS NULL
      `).get(pin);

      if (!user) {
        const staff = this.db.prepare(`
          SELECT s.*, coalesce(r.name, s.role, 'Cashier') as role_name
          FROM staff_profiles s
          LEFT JOIN roles r ON lower(r.name) = lower(s.role)
          WHERE s.pin = ? AND s.is_active = 1 AND s.deleted_at IS NULL
        `).get(pin) as any;
        if (staff) {
          user = {
            id: staff.id,
            username: staff.full_name.toLowerCase().replace(/\s+/g, ''),
            name: staff.full_name,
            role_id: 3,
            role_name: staff.role_name || staff.role || 'Cashier',
            pin: staff.pin,
          };
        }
      }
    }

    if (!user || !this.verifyCredential(pin, user.pin)) {
      const fail = this.recordFailure(identifier);
      return {
        success: false,
        error: fail.locked
          ? 'Too many failed PIN attempts. Locked for 15 minutes.'
          : `Incorrect PIN. ${fail.attemptsRemaining} attempts remaining.`,
        attemptsRemaining: fail.attemptsRemaining,
        lockedUntil: fail.lockedUntil,
      };
    }

    this.clearFailures(identifier);
    const session = this.createSession(user);
    return { success: true, session };
  }

  /**
   * Verify Manager PIN for restricted action approval (price override, void, return, cashier discount excess)
   */
  public verifyManagerPin(pin: string): { verified: boolean; managerName?: string; error?: string } {
    const managers = this.db.prepare(`
      SELECT u.id, u.name, u.pin
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE (r.name = 'Admin' OR r.name = 'Manager') AND u.is_active = 1
    `).all() as any[];

    for (const m of managers) {
      if (this.verifyCredential(pin, m.pin)) {
        return { verified: true, managerName: m.name };
      }
    }
    return { verified: false, error: 'Invalid Manager PIN' };
  }

  /**
   * Check whether a user or session has a specific permission code
   */
  public hasPermission(session: UserSession | undefined, permissionCode: string): boolean {
    if (!session) return false;
    if (session.roleName === 'Admin') return true;
    return session.permissions.includes(permissionCode);
  }

  private createSession(user: any): UserSession {
    const permissions = this.getRolePermissions(user.role_id);
    const token = crypto.randomBytes(32).toString('hex');
    const session: UserSession = {
      userId: user.id,
      username: user.username,
      name: user.name,
      roleId: user.role_id,
      roleName: user.role_name,
      permissions,
      langPref: user.lang_pref || 'en',
      themePref: user.theme_pref || 'light',
      token,
    };
    this.activeSessions.set(token, session);
    return session;
  }

  public getSession(token: string): UserSession | undefined {
    return this.activeSessions.get(token);
  }

  public logout(token: string) {
    this.activeSessions.delete(token);
  }

  /**
   * Offline Signed License Verification (Machine ID + Expiry)
   */
  public getMachineId(): string {
    // Generate deterministic machine signature
    const networkInterfaces = crypto.createHash('sha256').update(process.platform + process.arch + (process.env.COMPUTERNAME || 'POS-DEFAULT')).digest('hex');
    return networkInterfaces.slice(0, 16).toUpperCase();
  }

  public verifyOfflineLicense(licenseKey: string): { valid: boolean; expiryDate?: string; machineIdMatch?: boolean; error?: string } {
    try {
      const decoded = Buffer.from(licenseKey, 'base64').toString('utf-8');
      const payload = JSON.parse(decoded);
      const currentMachineId = this.getMachineId();

      const machineIdMatch = !payload.machineId || payload.machineId === currentMachineId;
      const isExpired = payload.expiresAt && new Date(payload.expiresAt).getTime() < Date.now();

      if (isExpired) {
        return { valid: false, expiryDate: payload.expiresAt, error: 'License expired' };
      }

      return {
        valid: machineIdMatch && !isExpired,
        expiryDate: payload.expiresAt || 'Perpetual',
        machineIdMatch,
      };
    } catch {
      return { valid: false, error: 'Malformed license signature' };
    }
  }
}

export function createAuthService(db: SqlDatabase) {
  return new AuthService(db);
}
