import { Request, Response, NextFunction } from 'express';
import { ZodError, z } from 'zod';
import { logger } from '../lib/logger';

// Auth schemas
export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

// Sentiment schemas
export const analyzeSchema = z.object({
  text: z.string().min(1, 'Text is required').max(10000, 'Text is too long'),
  senderName: z.string().max(100).optional(),
  subject: z.string().max(500).optional(),
});

export const replySchema = z.object({
  emailBody: z.string().min(1, 'Email body is required').max(10000),
  emailSubject: z.string().max(500).optional(),
  senderName: z.string().max(100).optional(),
  sentiment: z.enum(['positive', 'neutral', 'negative']).optional(),
  tone: z.enum(['professional', 'casual', 'friendly', 'formal']).optional(),
  length: z.enum(['short', 'medium', 'long']).optional(),
});

export const fullAnalysisSchema = z.object({
  text: z.string().min(1, 'Text is required').max(10000, 'Text is too long'),
  senderName: z.string().max(100).optional(),
  subject: z.string().max(500).optional(),
});

// Validation middleware factory
export function validateBody(schema: z.ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const errors = error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message,
        }));
        logger.warn({ errors }, 'Validation failed');
        res.status(400).json({ 
          error: 'Validation failed', 
          details: errors 
        });
      } else {
        next(error);
      }
    }
  };
}
