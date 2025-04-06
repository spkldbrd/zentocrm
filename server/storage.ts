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
  updateContactNotes(id: number, notes: string, userId?: number, userName?: string): Promise<Contact | undefined>;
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
    
    if (contact) {
      // Parse the noteHistory if needed
      if (contact.noteHistory) {
        if (typeof contact.noteHistory === 'string') {
          try {
            contact.noteHistory = JSON.parse(contact.noteHistory);
          } catch (e) {
            contact.noteHistory = [];
          }
        }
      } else {
        contact.noteHistory = [];
      }
    }
    
    return contact;
  }

  async getContacts(filters: ContactFilters = {}): Promise<Contact[]> {
    try {
      // Fall back to using a raw SQL query which is easier to work with for complex filters
      let query = `
        SELECT * FROM contacts
        WHERE 1=1
      `;
      const params: any[] = [];
      let paramIndex = 1;
      
      // Apply search filter
      if (filters.search) {
        const searchTerm = `%${filters.search}%`;
        query += `
          AND (
            name ILIKE $${paramIndex} OR
            email ILIKE $${paramIndex} OR
            company ILIKE $${paramIndex} OR
            notes ILIKE $${paramIndex}
          )
        `;
        params.push(searchTerm);
        paramIndex++;
      }
      
      // Apply area code filter
      if (filters.areaCode) {
        const areaCodes = filters.areaCode.split(',').map(code => code.trim());
        const areaCodeConditions = areaCodes.map((_, i) => `SUBSTRING(phone FROM 1 FOR 3) = $${paramIndex + i}`);
        query += ` AND (${areaCodeConditions.join(' OR ')})`;
        params.push(...areaCodes);
        paramIndex += areaCodes.length;
      }
      
      // Apply contact type filter
      if (filters.contactType) {
        query += ` AND contact_type = $${paramIndex}`;
        params.push(filters.contactType);
        paramIndex++;
      }
      
      // Apply last activity filter
      if (filters.lastActivity) {
        const daysAgo = parseInt(filters.lastActivity);
        if (!isNaN(daysAgo)) {
          const cutoffDate = new Date();
          cutoffDate.setDate(cutoffDate.getDate() - daysAgo);
          query += ` AND last_activity_date >= $${paramIndex}`;
          params.push(cutoffDate);
          paramIndex++;
        }
      }
      
      // Add sorting
      if (filters.sort) {
        const [field, direction] = filters.sort.split(':');
        const sortDir = direction === 'desc' ? 'DESC' : 'ASC';
        
        switch (field) {
          case 'name':
            query += ` ORDER BY name ${sortDir}`;
            break;
          case 'email':
            query += ` ORDER BY email ${sortDir}, name ASC`;
            break;
          case 'areaCode':
            query += ` ORDER BY SUBSTRING(phone FROM 1 FOR 3) ${sortDir}, name ASC`;
            break;
          case 'lastActivity':
            query += ` ORDER BY last_activity_date ${sortDir}, name ASC`;
            break;
          case 'company':
            query += ` ORDER BY company ${sortDir}, name ASC`;
            break;
          default:
            query += ` ORDER BY name ASC`;
        }
      } else {
        // Default sort by name
        query += ` ORDER BY name ASC`;
      }
      
      // Execute the query with the database
      const { rows } = await pool.query(query, params);
      
      // Process results to ensure noteHistory is properly handled
      const processedContacts = rows.map((row: any) => {
        // Parse the noteHistory JSON if it's a string
        if (row.note_history && typeof row.note_history === 'string') {
          try {
            row.noteHistory = JSON.parse(row.note_history);
          } catch (e) {
            // If parsing fails, set to empty array
            row.noteHistory = [];
          }
        } else if (row.note_history) {
          // If it's already an object (JSONB column), just assign it
          row.noteHistory = row.note_history;
        } else {
          // Default to empty array if note_history is null/undefined
          row.noteHistory = [];
        }
        
        // Map DB snake_case to camelCase if needed
        if (row.last_activity_date) {
          row.lastActivityDate = row.last_activity_date;
        }
        if (row.contact_type) {
          row.contactType = row.contact_type;
        }
        
        return row as Contact;
      });
      
      return processedContacts;
    } catch (error) {
      console.error("Error in getContacts:", error);
      throw error;
    }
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

  async updateContactNotes(id: number, notes: string, userId?: number, userName?: string): Promise<Contact | undefined> {
    const now = new Date();
    
    // Get the current contact to access its note history
    const contact = await this.getContact(id);
    if (!contact) return undefined;

    // Create a new note history entry
    const noteEntry = {
      content: notes,
      timestamp: now.toISOString(),
      userId,
      userName
    };

    // Prepare the note history array
    // Get existing history or initialize with empty array if not present
    const currentHistory = Array.isArray(contact.noteHistory) ? contact.noteHistory : [];
    
    // Add the new note to the beginning of the history array (most recent first)
    const updatedHistory = [noteEntry, ...currentHistory].slice(0, 10); // Keep only the last 10 notes
    
    // Update the contact with the new notes and history
    const [updatedContact] = await db
      .update(contacts)
      .set({
        notes,
        noteHistory: updatedHistory,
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
