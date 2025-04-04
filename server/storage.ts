import { 
  User, InsertUser, Contact, InsertContact, 
  Segment, InsertSegment, PasswordResetToken,
  users, contacts, segments, passwordResetTokens
} from "@shared/schema";
import { db } from "./db";
import { eq, and, or, like, gte, desc, asc, sql } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

const PostgresSessionStore = connectPg(session);

// Storage interface
export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUsers(): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, userData: Partial<InsertUser>): Promise<User | undefined>;
  updateUserLastLogin(id: number): Promise<void>;
  updateUserPassword(id: number, password: string): Promise<void>;
  deleteUser(id: number): Promise<boolean>;

  // Contact operations
  getContact(id: number): Promise<Contact | undefined>;
  getContacts(filters?: ContactFilters): Promise<Contact[]>;
  createContact(contact: InsertContact): Promise<Contact>;
  updateContact(id: number, contactData: Partial<InsertContact>): Promise<Contact | undefined>;
  updateContactNotes(id: number, notes: string): Promise<Contact | undefined>;
  deleteContact(id: number): Promise<boolean>;

  // Segment operations
  getSegment(id: number): Promise<Segment | undefined>;
  getSegments(): Promise<Segment[]>;
  createSegment(segment: InsertSegment): Promise<Segment>;
  updateSegment(id: number, segmentData: Partial<InsertSegment>): Promise<Segment | undefined>;
  deleteSegment(id: number): Promise<boolean>;

  // Password reset operations
  createPasswordResetToken(userId: number, token: string, expiresAt: Date): Promise<PasswordResetToken>;
  getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined>;
  markTokenAsUsed(id: number): Promise<void>;

  // Session store
  sessionStore: any; // session.Store type
}

// Contact filters type
export interface ContactFilters {
  search?: string;
  sort?: string;
  areaCode?: string;
  contactType?: string;
  lastActivity?: string;
}

// In-memory storage implementation
export class DatabaseStorage implements IStorage {
  sessionStore: any; // session.Store type

  constructor() {
    this.sessionStore = new PostgresSessionStore({
      pool,
      createTableIfMissing: true
    });
  }

  // User operations
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.username, username));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email));
    return user;
  }

  async getUsers(): Promise<User[]> {
    return db.select().from(users);
  }

  async createUser(userData: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .returning();
    return user;
  }

  async updateUser(id: number, userData: Partial<InsertUser>): Promise<User | undefined> {
    const [updatedUser] = await db
      .update(users)
      .set(userData)
      .where(eq(users.id, id))
      .returning();
    return updatedUser;
  }

  async updateUserLastLogin(id: number): Promise<void> {
    await db
      .update(users)
      .set({ lastLogin: new Date() })
      .where(eq(users.id, id));
  }

  async updateUserPassword(id: number, password: string): Promise<void> {
    await db
      .update(users)
      .set({ password })
      .where(eq(users.id, id));
  }

  async deleteUser(id: number): Promise<boolean> {
    const result = await db
      .delete(users)
      .where(eq(users.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  // Contact operations
  async getContact(id: number): Promise<Contact | undefined> {
    const [contact] = await db
      .select()
      .from(contacts)
      .where(eq(contacts.id, id));
    return contact;
  }

  async getContacts(filters: ContactFilters = {}): Promise<Contact[]> {
    // Build query with conditions
    let query = db.select().from(contacts);
    const conditions = [];
    
    // Apply search filter
    if (filters.search) {
      const searchTerm = `%${filters.search}%`;
      conditions.push(
        or(
          like(contacts.name, searchTerm),
          like(contacts.email, searchTerm),
          like(contacts.company, searchTerm),
          like(contacts.notes, searchTerm)
        )
      );
    }
    
    // Apply area code filter
    if (filters.areaCode) {
      const areaCodes = filters.areaCode.split(',').map(code => code.trim());
      conditions.push(
        or(...areaCodes.map(code => 
          sql`substring(${contacts.phone}, 1, 3) = ${code}`
        ))
      );
    }
    
    // Apply contact type filter
    if (filters.contactType) {
      conditions.push(eq(contacts.contactType, filters.contactType));
    }
    
    // Apply last activity filter
    if (filters.lastActivity) {
      const daysAgo = parseInt(filters.lastActivity);
      if (!isNaN(daysAgo)) {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - daysAgo);
        conditions.push(gte(contacts.lastActivityDate, cutoffDate));
      }
    }
    
    // Apply all conditions
    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }
    
    // Handle sorting with a simpler approach
    if (filters.sort) {
      const [field, direction] = filters.sort.split(':');
      const isDesc = direction === 'desc';
      
      // First apply the sort we're looking for
      switch (field) {
        case 'name':
          query = isDesc ? query.orderBy(desc(contacts.name)) : query.orderBy(asc(contacts.name));
          break;
        case 'email':
          query = isDesc ? query.orderBy(desc(contacts.email)) : query.orderBy(asc(contacts.email));
          break;
        case 'areaCode':
          // For area code, we need to use a SQL expression
          if (isDesc) {
            query = query.orderBy(desc(sql`substring(${contacts.phone}, 1, 3)`));
          } else {
            query = query.orderBy(asc(sql`substring(${contacts.phone}, 1, 3)`));
          }
          break;
        case 'lastActivity':
          query = isDesc 
            ? query.orderBy(desc(contacts.lastActivityDate))
            : query.orderBy(asc(contacts.lastActivityDate));
          break;
        case 'company':
          query = isDesc ? query.orderBy(desc(contacts.company)) : query.orderBy(asc(contacts.company));
          break;
      }
      
      // Add secondary sort by name for consistency
      if (field !== 'name') {
        query = query.orderBy(asc(contacts.name));
      }
    } else {
      // Default sort by name
      query = query.orderBy(asc(contacts.name));
    }
    
    return query;
  }

  async createContact(contactData: InsertContact): Promise<Contact> {
    const now = new Date();
    const [contact] = await db
      .insert(contacts)
      .values({
        ...contactData,
        lastActivityDate: now,
        createdAt: now,
        updatedAt: now
      })
      .returning();
    return contact;
  }

  async updateContact(id: number, contactData: Partial<InsertContact>): Promise<Contact | undefined> {
    const [updatedContact] = await db
      .update(contacts)
      .set({
        ...contactData,
        updatedAt: new Date()
      })
      .where(eq(contacts.id, id))
      .returning();
    return updatedContact;
  }

  async updateContactNotes(id: number, notes: string): Promise<Contact | undefined> {
    const now = new Date();
    const [updatedContact] = await db
      .update(contacts)
      .set({
        notes,
        lastActivityDate: now,
        updatedAt: now
      })
      .where(eq(contacts.id, id))
      .returning();
    return updatedContact;
  }

  async deleteContact(id: number): Promise<boolean> {
    const result = await db
      .delete(contacts)
      .where(eq(contacts.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  // Segment operations
  async getSegment(id: number): Promise<Segment | undefined> {
    const [segment] = await db
      .select()
      .from(segments)
      .where(eq(segments.id, id));
    return segment;
  }

  async getSegments(): Promise<Segment[]> {
    return db.select().from(segments);
  }

  async createSegment(segmentData: InsertSegment): Promise<Segment> {
    const now = new Date();
    const [segment] = await db
      .insert(segments)
      .values({
        ...segmentData,
        createdAt: now,
        updatedAt: now
      })
      .returning();
    return segment;
  }

  async updateSegment(id: number, segmentData: Partial<InsertSegment>): Promise<Segment | undefined> {
    const [updatedSegment] = await db
      .update(segments)
      .set({
        ...segmentData,
        updatedAt: new Date()
      })
      .where(eq(segments.id, id))
      .returning();
    return updatedSegment;
  }

  async deleteSegment(id: number): Promise<boolean> {
    const result = await db
      .delete(segments)
      .where(eq(segments.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  // Password reset operations
  async createPasswordResetToken(userId: number, token: string, expiresAt: Date): Promise<PasswordResetToken> {
    const [resetToken] = await db
      .insert(passwordResetTokens)
      .values({
        userId,
        token,
        expiresAt,
        createdAt: new Date()
      })
      .returning();
    return resetToken;
  }

  async getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined> {
    const [resetToken] = await db
      .select()
      .from(passwordResetTokens)
      .where(eq(passwordResetTokens.token, token));
    return resetToken;
  }

  async markTokenAsUsed(id: number): Promise<void> {
    await db
      .update(passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(eq(passwordResetTokens.id, id));
  }
}

// Use database storage instead of in-memory storage
export const storage = new DatabaseStorage();
