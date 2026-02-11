import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { statusResponse } from '../utils/response.utils.js';
import type { JwtPayload } from 'jsonwebtoken';

// JWT payload shape emitted by signIn: supports email or phoneNumber
export type AuthUser = {
  user_id: string; // userId
  email?: string;
  phoneNumber?: string;
};

export const optionalAuthMiddleware = (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.header('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return statusResponse.fail(res, 'JWT secret not configured', 500);
    }

    const decoded = jwt.verify(token as string, secret) as JwtPayload | string;
    if (
      typeof decoded === 'string' ||
      !decoded ||
      typeof (decoded as any).user_id === 'undefined'
    ) {
      return next();
    }

    const authUser: AuthUser = {
      user_id: String((decoded as any).user_id),
      email: (decoded as any).email,
      phoneNumber: (decoded as any).phoneNumber,
    };

    req.user = authUser;
    return next();
  } catch {
    // If token invalid, proceed as unauthenticated rather than erroring
    return next();
  }
};

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.header('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return statusResponse.fail(res, 'Authorization header missing or malformed', 401);
    }

    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return statusResponse.fail(res, 'JWT secret not configured', 500);
    }

    const decoded = jwt.verify(token as string, secret) as JwtPayload | string;
    console.log("Decoded token payload:", decoded);

    // Ensure decoded is an object and contains required user_id field
    if (
      typeof decoded === 'string' ||
      !decoded ||
      typeof (decoded as any).user_id === 'undefined'
    ) {
      console.log("Token validation failed - missing user_id");
      return statusResponse.fail(res, 'Invalid token payload', 401);
    }

    const authUser: AuthUser = {
      user_id: String((decoded as any).user_id),
      email: (decoded as any).email,
      phoneNumber: (decoded as any).phoneNumber,
    };

    req.user = authUser;
    console.log("auth users", authUser)
    return next();
  } catch (error) {
    console.log("JWT verification error:", error);
    return statusResponse.fail(res, 'Invalid or expired token', 401);
  }
};