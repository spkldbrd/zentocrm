import { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth } from "./auth";
import { initializeEmailTransporter, sendInvitationEmail, sendPasswordResetEmail } from "./mail";
import { ZodError } from "zod";
import { contactSchema, insertUserSchema, loginSchema, passwordResetRequestSchema, passwordResetSchema, segmentSchema } from "@shared/schema";
import { fromZodError } from "zod-validation-error";

// Middleware to check if user is authenticated
const isAuthenticated = (req: Request, res: Response, next: Function) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ message: "Unauthorized" });
};

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup authentication
  setupAuth(app);

  // Initialize email service
  initializeEmailTransporter();

  // Error handler for Zod validation errors
  const handleZodError = (err: unknown, res: Response) => {
    if (err instanceof ZodError) {
      return res.status(400).json({ 
        message: "Validation error", 
        errors: fromZodError(err).message 
      });
    }
    throw err;
  };

  // Contacts API
  app.get("/api/contacts", isAuthenticated, async (req, res) => {
    try {
      const { search, sort, areaCode, contactType, lastActivity } = req.query;
      const contacts = await storage.getContacts({
        search: search as string,
        sort: sort as string,
        areaCode: areaCode as string,
        contactType: contactType as string,
        lastActivity: lastActivity as string
      });
      res.json(contacts);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch contacts" });
    }
  });

  app.get("/api/contacts/:id", isAuthenticated, async (req, res) => {
    try {
      const contact = await storage.getContact(parseInt(req.params.id));
      if (!contact) {
        return res.status(404).json({ message: "Contact not found" });
      }
      res.json(contact);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch contact" });
    }
  });

  app.post("/api/contacts", isAuthenticated, async (req, res) => {
    try {
      const contactData = contactSchema.parse(req.body);
      const contact = await storage.createContact(contactData);
      res.status(201).json(contact);
    } catch (err) {
      handleZodError(err, res);
    }
  });

  app.put("/api/contacts/:id", isAuthenticated, async (req, res) => {
    try {
      const contactData = contactSchema.parse(req.body);
      const contact = await storage.updateContact(parseInt(req.params.id), contactData);
      if (!contact) {
        return res.status(404).json({ message: "Contact not found" });
      }
      res.json(contact);
    } catch (err) {
      handleZodError(err, res);
    }
  });

  app.delete("/api/contacts/:id", isAuthenticated, async (req, res) => {
    try {
      const success = await storage.deleteContact(parseInt(req.params.id));
      if (!success) {
        return res.status(404).json({ message: "Contact not found" });
      }
      res.status(204).send();
    } catch (err) {
      res.status(500).json({ message: "Failed to delete contact" });
    }
  });

  app.post("/api/contacts/:id/notes", isAuthenticated, async (req, res) => {
    try {
      const { notes } = req.body;
      if (!notes) {
        return res.status(400).json({ message: "Notes are required" });
      }
      
      // Get the current user from the request
      const user = req.user;
      
      // Pass user ID and name to the updateContactNotes method
      const contact = await storage.updateContactNotes(
        parseInt(req.params.id), 
        notes, 
        user?.id, 
        user?.name
      );
      
      if (!contact) {
        return res.status(404).json({ message: "Contact not found" });
      }
      
      res.json(contact);
    } catch (err) {
      res.status(500).json({ message: "Failed to update contact notes" });
    }
  });

  // Segments API
  app.get("/api/segments", isAuthenticated, async (req, res) => {
    try {
      const segments = await storage.getSegments();
      res.json(segments);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch segments" });
    }
  });

  app.get("/api/segments/:id", isAuthenticated, async (req, res) => {
    try {
      const segment = await storage.getSegment(parseInt(req.params.id));
      if (!segment) {
        return res.status(404).json({ message: "Segment not found" });
      }
      res.json(segment);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch segment" });
    }
  });

  app.post("/api/segments", isAuthenticated, async (req, res) => {
    try {
      const segmentData = segmentSchema.parse(req.body);
      const segment = await storage.createSegment(segmentData);
      res.status(201).json(segment);
    } catch (err) {
      handleZodError(err, res);
    }
  });

  app.put("/api/segments/:id", isAuthenticated, async (req, res) => {
    try {
      const segmentData = segmentSchema.parse(req.body);
      const segment = await storage.updateSegment(parseInt(req.params.id), segmentData);
      if (!segment) {
        return res.status(404).json({ message: "Segment not found" });
      }
      res.json(segment);
    } catch (err) {
      handleZodError(err, res);
    }
  });

  app.delete("/api/segments/:id", isAuthenticated, async (req, res) => {
    try {
      const success = await storage.deleteSegment(parseInt(req.params.id));
      if (!success) {
        return res.status(404).json({ message: "Segment not found" });
      }
      res.status(204).send();
    } catch (err) {
      res.status(500).json({ message: "Failed to delete segment" });
    }
  });

  // Users API
  app.get("/api/users", isAuthenticated, async (req, res) => {
    try {
      // Check if user is an administrator
      if (req.user?.role !== "administrator") {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const users = await storage.getUsers();
      res.json(users);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.post("/api/users", isAuthenticated, async (req, res) => {
    try {
      // Check if user is an administrator
      if (req.user?.role !== "administrator") {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const userData = insertUserSchema.parse(req.body);
      const user = await storage.createUser(userData);

      // In a real application, we would send an invitation email
      const baseUrl = req.protocol + '://' + req.get('host');
      const inviteLink = `${baseUrl}/auth?invite=${user.id}`;
      
      try {
        await sendInvitationEmail(
          user.email, 
          user.name, 
          inviteLink, 
          req.user.name
        );
      } catch (emailErr) {
        console.error("Failed to send invitation email:", emailErr);
      }
      
      res.status(201).json(user);
    } catch (err) {
      handleZodError(err, res);
    }
  });

  app.put("/api/users/:id", isAuthenticated, async (req, res) => {
    try {
      // Check if user is an administrator or updating their own profile
      if (req.user?.role !== "administrator" && req.user?.id !== parseInt(req.params.id)) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const userData = insertUserSchema.parse(req.body);
      const user = await storage.updateUser(parseInt(req.params.id), userData);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json(user);
    } catch (err) {
      handleZodError(err, res);
    }
  });

  app.delete("/api/users/:id", isAuthenticated, async (req, res) => {
    try {
      // Check if user is an administrator
      if (req.user?.role !== "administrator") {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      // Prevent self-deletion
      if (req.user.id === parseInt(req.params.id)) {
        return res.status(400).json({ message: "Cannot delete your own account" });
      }
      
      const success = await storage.deleteUser(parseInt(req.params.id));
      
      if (!success) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.status(204).send();
    } catch (err) {
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  // Create HTTP server
  const httpServer = createServer(app);

  return httpServer;
}
