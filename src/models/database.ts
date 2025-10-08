/**
 * Database layer using lowdb (JSON-based, no native dependencies)
 */
import { Low } from 'lowdb';
import { JSONFile } from 'lowdb/node';
import config from '../config';
import logger from '../utils/logger';
import { User, Session, ConversationState } from '../types';
import path from 'path';
import fs from 'fs';

interface DatabaseSchema {
  users: User[];
  sessions: Session[];
  oauthStates: Array<{
    state: string;
    sessionId: string | null;
    createdAt: number;
    expiresAt: number;
  }>;
}

class DatabaseManager {
  private db: Low<DatabaseSchema>;

  constructor() {
    // Ensure data directory exists
    const dataDir = path.dirname(config.database.path);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    // Initialize lowdb with JSON file
    const adapter = new JSONFile<DatabaseSchema>(config.database.path);
    this.db = new Low<DatabaseSchema>(adapter, {
      users: [],
      sessions: [],
      oauthStates: [],
    });

    this.initialize();
  }

  private async initialize(): Promise<void> {
    try {
      await this.db.read();
      
      // Initialize with default data if needed
      this.db.data ||= { users: [], sessions: [], oauthStates: [] };
      
      await this.db.write();
      logger.info('Database initialized', { path: config.database.path });
    } catch (error) {
      logger.error('Failed to initialize database', { error });
      throw error;
    }
  }

  // User operations
  createUser(user: User): void {
    this.db.data.users.push(user);
    this.db.write();
  }

  getUserById(id: string): User | null {
    return this.db.data.users.find((u) => u.id === id) || null;
  }

  getUserByFacebookId(facebookUserId: string): User | null {
    return this.db.data.users.find((u) => u.facebookUserId === facebookUserId) || null;
  }

  updateUser(id: string, updates: Partial<User>): void {
    const index = this.db.data.users.findIndex((u) => u.id === id);
    if (index !== -1) {
      this.db.data.users[index] = {
        ...this.db.data.users[index],
        ...updates,
        updatedAt: Date.now(),
      };
      this.db.write();
    }
  }

  deleteUser(id: string): void {
    this.db.data.users = this.db.data.users.filter((u) => u.id !== id);
    // Also delete related sessions
    this.db.data.sessions = this.db.data.sessions.filter((s) => s.userId !== id);
    this.db.write();
  }

  // Session operations
  createSession(session: Session): void {
    this.db.data.sessions.push(session);
    this.db.write();
  }

  getSessionById(id: string): Session | null {
    return this.db.data.sessions.find((s) => s.id === id) || null;
  }

  getSessionsByUserId(userId: string): Session[] {
    return this.db.data.sessions
      .filter((s) => s.userId === userId)
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  updateSession(id: string, conversationState: ConversationState): void {
    const index = this.db.data.sessions.findIndex((s) => s.id === id);
    if (index !== -1) {
      this.db.data.sessions[index].conversationState = conversationState;
      this.db.data.sessions[index].updatedAt = Date.now();
      this.db.write();
    }
  }

  deleteSession(id: string): void {
    this.db.data.sessions = this.db.data.sessions.filter((s) => s.id !== id);
    this.db.write();
  }

  // OAuth state operations (for CSRF protection)
  createOAuthState(state: string, sessionId: string | null, expiresInSeconds: number = 600): void {
    const now = Date.now();
    this.db.data.oauthStates.push({
      state,
      sessionId,
      createdAt: now,
      expiresAt: now + expiresInSeconds * 1000,
    });
    this.db.write();
  }

  validateOAuthState(state: string): { valid: boolean; sessionId: string | null } {
    const oauthState = this.db.data.oauthStates.find((s) => s.state === state);

    if (!oauthState) {
      return { valid: false, sessionId: null };
    }

    const isExpired = Date.now() > oauthState.expiresAt;
    if (isExpired) {
      this.deleteOAuthState(state);
      return { valid: false, sessionId: null };
    }

    return { valid: true, sessionId: oauthState.sessionId };
  }

  deleteOAuthState(state: string): void {
    this.db.data.oauthStates = this.db.data.oauthStates.filter((s) => s.state !== state);
    this.db.write();
  }

  cleanupExpiredOAuthStates(): void {
    const now = Date.now();
    const beforeCount = this.db.data.oauthStates.length;
    this.db.data.oauthStates = this.db.data.oauthStates.filter((s) => s.expiresAt >= now);
    const afterCount = this.db.data.oauthStates.length;
    
    if (beforeCount !== afterCount) {
      this.db.write();
      logger.info('Cleaned up expired OAuth states', { count: beforeCount - afterCount });
    }
  }

  // Cleanup and maintenance
  close(): void {
    logger.info('Database connection closed');
  }
}

// Singleton instance
let dbInstance: DatabaseManager | null = null;

export function getDatabase(): DatabaseManager {
  if (!dbInstance) {
    dbInstance = new DatabaseManager();
  }
  return dbInstance;
}

export default DatabaseManager;
