import { 
  User, InsertUser, Contact, InsertContact, 
  Segment, InsertSegment, PasswordResetToken 
} from "@shared/schema";
import session from "express-session";
import createMemoryStore from "memorystore";

const MemoryStore = createMemoryStore(session);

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
  sessionStore: session.SessionStore;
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
export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private contacts: Map<number, Contact>;
  private segments: Map<number, Segment>;
  private passwordResetTokens: Map<number, PasswordResetToken>;
  private userIdCounter: number;
  private contactIdCounter: number;
  private segmentIdCounter: number;
  private tokenIdCounter: number;
  sessionStore: session.SessionStore;

  constructor() {
    this.users = new Map();
    this.contacts = new Map();
    this.segments = new Map();
    this.passwordResetTokens = new Map();
    this.userIdCounter = 1;
    this.contactIdCounter = 1;
    this.segmentIdCounter = 1;
    this.tokenIdCounter = 1;
    this.sessionStore = new MemoryStore({
      checkPeriod: 86400000 // Prune expired entries every 24h
    });

    // Initialize with an admin user
    this.createUser({
      name: "Admin User",
      email: "admin@example.com",
      username: "admin",
      password: "$2b$10$IFZxYPj.4v2Xzb2lhpOMHeIjPfA8s45XhEY8f8TDyLkE2QCsqcQgm", // password: "admin123"
      role: "administrator"
    });
  }

  // User operations
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username.toLowerCase() === username.toLowerCase()
    );
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.email.toLowerCase() === email.toLowerCase()
    );
  }

  async getUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  async createUser(userData: InsertUser): Promise<User> {
    const id = this.userIdCounter++;
    const now = new Date();
    const user: User = { 
      ...userData, 
      id,
      lastLogin: null
    };
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: number, userData: Partial<InsertUser>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;

    const updatedUser = { ...user, ...userData };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async updateUserLastLogin(id: number): Promise<void> {
    const user = this.users.get(id);
    if (user) {
      user.lastLogin = new Date();
      this.users.set(id, user);
    }
  }

  async updateUserPassword(id: number, password: string): Promise<void> {
    const user = this.users.get(id);
    if (user) {
      user.password = password;
      this.users.set(id, user);
    }
  }

  async deleteUser(id: number): Promise<boolean> {
    return this.users.delete(id);
  }

  // Contact operations
  async getContact(id: number): Promise<Contact | undefined> {
    return this.contacts.get(id);
  }

  async getContacts(filters: ContactFilters = {}): Promise<Contact[]> {
    let contacts = Array.from(this.contacts.values());

    // Apply search filter
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      contacts = contacts.filter(contact => 
        contact.name.toLowerCase().includes(searchTerm) ||
        contact.email.toLowerCase().includes(searchTerm) ||
        contact.company?.toLowerCase().includes(searchTerm) ||
        contact.notes?.toLowerCase().includes(searchTerm)
      );
    }

    // Apply area code filter
    if (filters.areaCode) {
      const areaCodes = filters.areaCode.split(',').map(code => code.trim());
      contacts = contacts.filter(contact => {
        const contactAreaCode = contact.phone.substring(0, 3);
        return areaCodes.includes(contactAreaCode);
      });
    }

    // Apply contact type filter
    if (filters.contactType) {
      contacts = contacts.filter(contact => contact.contactType === filters.contactType);
    }

    // Apply last activity filter
    if (filters.lastActivity) {
      const daysAgo = parseInt(filters.lastActivity);
      if (!isNaN(daysAgo)) {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - daysAgo);
        contacts = contacts.filter(contact => 
          contact.lastActivityDate && new Date(contact.lastActivityDate) >= cutoffDate
        );
      }
    }

    // Apply sorting
    if (filters.sort) {
      const [field, direction] = filters.sort.split(':');
      const isAsc = direction !== 'desc';
      
      contacts.sort((a, b) => {
        let valueA: any, valueB: any;
        
        switch (field) {
          case 'name':
            valueA = a.name;
            valueB = b.name;
            break;
          case 'email':
            valueA = a.email;
            valueB = b.email;
            break;
          case 'areaCode':
            valueA = a.phone.substring(0, 3);
            valueB = b.phone.substring(0, 3);
            break;
          case 'lastActivity':
            valueA = a.lastActivityDate ? new Date(a.lastActivityDate).getTime() : 0;
            valueB = b.lastActivityDate ? new Date(b.lastActivityDate).getTime() : 0;
            break;
          case 'company':
            valueA = a.company || '';
            valueB = b.company || '';
            break;
          default:
            valueA = a.name;
            valueB = b.name;
        }
        
        if (valueA < valueB) return isAsc ? -1 : 1;
        if (valueA > valueB) return isAsc ? 1 : -1;
        return 0;
      });
    }

    return contacts;
  }

  async createContact(contactData: InsertContact): Promise<Contact> {
    const id = this.contactIdCounter++;
    const now = new Date();
    const contact: Contact = {
      ...contactData,
      id,
      lastActivityDate: now,
      createdAt: now,
      updatedAt: now
    };
    this.contacts.set(id, contact);
    return contact;
  }

  async updateContact(id: number, contactData: Partial<InsertContact>): Promise<Contact | undefined> {
    const contact = this.contacts.get(id);
    if (!contact) return undefined;

    const updatedContact = { 
      ...contact, 
      ...contactData,
      updatedAt: new Date()
    };
    this.contacts.set(id, updatedContact);
    return updatedContact;
  }

  async updateContactNotes(id: number, notes: string): Promise<Contact | undefined> {
    const contact = this.contacts.get(id);
    if (!contact) return undefined;

    const now = new Date();
    const updatedContact = { 
      ...contact,
      notes,
      lastActivityDate: now,
      updatedAt: now
    };
    this.contacts.set(id, updatedContact);
    return updatedContact;
  }

  async deleteContact(id: number): Promise<boolean> {
    return this.contacts.delete(id);
  }

  // Segment operations
  async getSegment(id: number): Promise<Segment | undefined> {
    return this.segments.get(id);
  }

  async getSegments(): Promise<Segment[]> {
    return Array.from(this.segments.values());
  }

  async createSegment(segmentData: InsertSegment): Promise<Segment> {
    const id = this.segmentIdCounter++;
    const now = new Date();
    const segment: Segment = {
      ...segmentData,
      id,
      createdAt: now,
      updatedAt: now
    };
    this.segments.set(id, segment);
    return segment;
  }

  async updateSegment(id: number, segmentData: Partial<InsertSegment>): Promise<Segment | undefined> {
    const segment = this.segments.get(id);
    if (!segment) return undefined;

    const updatedSegment = { 
      ...segment, 
      ...segmentData,
      updatedAt: new Date()
    };
    this.segments.set(id, updatedSegment);
    return updatedSegment;
  }

  async deleteSegment(id: number): Promise<boolean> {
    return this.segments.delete(id);
  }

  // Password reset operations
  async createPasswordResetToken(userId: number, token: string, expiresAt: Date): Promise<PasswordResetToken> {
    const id = this.tokenIdCounter++;
    const now = new Date();
    const resetToken: PasswordResetToken = {
      id,
      userId,
      token,
      expiresAt,
      usedAt: null,
      createdAt: now
    };
    this.passwordResetTokens.set(id, resetToken);
    return resetToken;
  }

  async getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined> {
    return Array.from(this.passwordResetTokens.values()).find(
      (resetToken) => resetToken.token === token
    );
  }

  async markTokenAsUsed(id: number): Promise<void> {
    const token = this.passwordResetTokens.get(id);
    if (token) {
      token.usedAt = new Date();
      this.passwordResetTokens.set(id, token);
    }
  }
}

export const storage = new MemStorage();
