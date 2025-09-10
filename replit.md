# ZENTO CRM - A Modern Customer Relationship Management System

## Overview

ZENTO CRM is a full-stack customer relationship management application built with React, Express.js, and PostgreSQL. The system provides contact management, user authentication, segmentation capabilities, and advanced filtering features for growing businesses. The application follows a modern monorepo structure with shared TypeScript schemas and a component-based architecture using shadcn/ui for the frontend.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite for fast development and hot reloading
- **UI Components**: shadcn/ui component library built on Radix UI primitives for accessibility and consistency
- **Styling**: Tailwind CSS with custom theme support and professional design tokens
- **State Management**: TanStack Query (React Query) for server state management and caching
- **Routing**: Wouter for lightweight client-side routing with protected routes
- **Forms**: React Hook Form with Zod validation for type-safe form handling
- **Authentication**: Context-based auth provider with session management

### Backend Architecture
- **Framework**: Express.js with TypeScript for the REST API server
- **Database ORM**: Drizzle ORM for type-safe database operations and migrations
- **Authentication**: Passport.js with local strategy and session-based auth using bcrypt for password hashing
- **Session Storage**: PostgreSQL session store for persistent sessions
- **Email Service**: Nodemailer integration for password reset and invitation emails
- **API Design**: RESTful endpoints with consistent error handling and Zod validation

### Database Design
- **Primary Database**: PostgreSQL with connection pooling via Neon serverless
- **Schema Management**: Drizzle Kit for migrations and schema synchronization
- **Core Tables**:
  - Users table with role-based access control (user/administrator)
  - Contacts table with comprehensive contact information and note history
  - Segments table for organizing contacts by area codes
  - Password reset tokens for secure password recovery
- **Data Validation**: Shared Zod schemas between frontend and backend

### Key Features Architecture
- **Contact Management**: Full CRUD operations with advanced filtering, search, and sorting
- **Segmentation**: Area code-based contact grouping with dynamic contact counting
- **Note System**: Contact notes with history tracking and user attribution
- **User Management**: Role-based access with admin-only user management capabilities
- **Advanced Filtering**: Multi-criteria filtering with segment creation from filter results

### Development Environment
- **Build System**: Vite for frontend bundling with esbuild for server compilation
- **Type Safety**: Comprehensive TypeScript configuration with strict mode enabled
- **Development Tools**: Hot module replacement, runtime error overlay, and development logging
- **Path Aliases**: Configured aliases for clean imports (@/, @shared/, @assets/)

## External Dependencies

### Database & Infrastructure
- **@neondatabase/serverless**: PostgreSQL serverless database with WebSocket support for real-time connections
- **connect-pg-simple**: PostgreSQL session store for Express sessions

### Frontend Dependencies
- **@tanstack/react-query**: Server state management and caching
- **@radix-ui/***: Comprehensive set of unstyled, accessible UI primitives
- **wouter**: Lightweight routing library for React applications
- **react-hook-form**: Performant forms with minimal re-renders
- **class-variance-authority**: Utility for creating component variants
- **tailwindcss**: Utility-first CSS framework
- **date-fns**: Modern JavaScript date utility library

### Backend Dependencies
- **drizzle-orm**: Type-safe ORM with excellent TypeScript support
- **passport**: Authentication middleware with local strategy
- **express-session**: Session middleware for user authentication
- **nodemailer**: Email sending capabilities for notifications
- **zod**: Runtime type validation and schema definition

### Development Tools
- **drizzle-kit**: Database migration and introspection tool
- **tsx**: TypeScript execution for development
- **@replit/vite-plugin-shadcn-theme-json**: Theme integration for Replit environment