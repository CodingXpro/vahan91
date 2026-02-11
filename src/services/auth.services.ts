import type { Request, Response } from 'express';
import { UsersProfile } from '../models/users.models.js';
import { UserProfileExtended } from '../models/user_extended.models.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { statusResponse } from '../utils/response.utils.js';
import dotenv from 'dotenv';
dotenv.config();

const saltRounds = 10;

// In-memory OTP store (for demo/dev only)
const otpStore: {
    [key: string]: { otp: string; expiresAt: number }
} = {};

function generateOtp() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

function setOtp(key: string, otp: string) {
    otpStore[key] = { otp, expiresAt: Date.now() + 5 * 60 * 1000 }; // 5 min expiry
}

function verifyOtp(key: string, otp: string) {
    const entry = otpStore[key];
    if (!entry) return false;
    if (Date.now() > entry.expiresAt) {
        delete otpStore[key];
        return false;
    }
    if (entry.otp !== otp) return false;
    delete otpStore[key];
    return true;
}

export const signUp = async (req: Request, res: Response) => {
    console.log("email", req.body);
    try {
        const {
            email,
            password,
        } = req.body;
        if (!email || !password) {
            return statusResponse.fail(res, 'Email and password are required', 400);
        }

        // Hash password before saving
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        const user = new UsersProfile({ email, password: hashedPassword });
        await user.save();

        // Create the associated user profile document
        await UserProfileExtended.create({
            userId: user._id,
        });

        // Issue JWT on successful sign up (same structure as signIn)
        const secret = process.env.JWT_SECRET;
        if (!secret) {
            return statusResponse.fail(res, 'JWT secret not configured', 500);
        }

        const userId = String((user as any)._id);
        const token = jwt.sign(
            { user_id: userId, email: user.email, phoneNumber: (user as any).phoneNumber },
            secret
        );

        return statusResponse.ok(res, 'User registered successfully', { token, userId }, 201);
    } catch (error) {
        return statusResponse.fail(res, 'Internal Server Error', 500);
    }
};

export const signIn = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;

        const user = await UsersProfile.findOne({ email });
        if (!user) {
            return statusResponse.fail(res, 'User not found', 404);
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return statusResponse.fail(res, 'Invalid password', 401);
        }

        const secret = process.env.JWT_SECRET;
        if (!secret) {
            return statusResponse.fail(res, 'JWT secret not configured', 500);
        }

        const userId = String((user as any)._id);
        const token = jwt.sign(
            { user_id: userId, email: user.email , phoneNumber: user.phoneNumber },
            secret
        );

        return statusResponse.ok(res, 'Login successful', { token, userId }, 200);
    } catch (error) {
        return statusResponse.fail(res, 'Internal Server Error', 500);
    }
}

// Send email OTP (in-memory, no email sent)
export const sendEmailOtp = async (req: Request, res: Response) => {
    try {
        const { email } = req.body as { email?: string };
        if (!email) {
            return statusResponse.fail(res, 'Email is required', 400);
        }
        const otp = generateOtp();
        setOtp(`email:${email}`, otp);
        // In real app, send OTP via email here
        return statusResponse.ok(res, 'OTP generated for email', { email, otp }, 200); // For dev, return OTP in response
    } catch (error) {
        console.error(error);
        return statusResponse.fail(res, 'Internal Server Error', 500);
    }
};

// Verify email OTP (in-memory)
export const verifyEmailOtp = async (req: Request, res: Response) => {
    try {
      const { email, code, password } = req.body as { email?: string; code?: string; password?: string };
      if (!email || !code) {
          return statusResponse.fail(res, 'Email and code are required', 400);
      }
      
      // Hash password if provided
      const hashedPassword = password ? await bcrypt.hash(password, saltRounds) : undefined;

      // Validate OTP
      const isValid = verifyOtp(`email:${email}`, code);
      if (!isValid) {
          return statusResponse.fail(res, 'Invalid or expired code', 400);
      }

      let user;
      // If a token is provided, link this email to the authenticated user
      if (req.user?.user_id) {
          // Prevent assigning an email that belongs to a different user
          const existingWithEmail = await UsersProfile.findOne({ email });
          if (existingWithEmail && String(existingWithEmail._id) !== req.user.user_id) {
              return statusResponse.fail(res, 'Email already in use by another account', 409);
          }

          user = await UsersProfile.findById(req.user.user_id);
          if (!user) {
              // Create user if authenticated user doesn't exist (edge case)
              user = new UsersProfile({
                  email,
                  password: hashedPassword,
                  stages: 'ACCOUNT_CREATED,EMAIL_VERIFIED',
              });
              await user.save();
              await UserProfileExtended.create({ userId: user._id });
          } else {
              user.email = email;
              // No password update for existing users
              // Ensure stages includes ACCOUNT_CREATED and EMAIL_VERIFIED
              const parts = new Set((user.stages || 'ACCOUNT_CREATED').split(',').filter(Boolean));
              parts.add('ACCOUNT_CREATED');
              parts.add('EMAIL_VERIFIED');
              user.stages = Array.from(parts).join(',');
              await user.save();
          }
      } else {
          // No token provided: create or fetch by email
          user = await UsersProfile.findOne({ email });
          if (!user) {
              user = new UsersProfile({
                  email,
                //   password: hashedPassword,
                  stages: 'ACCOUNT_CREATED,EMAIL_VERIFIED',
              });
              await user.save();
              await UserProfileExtended.create({ userId: user._id });
          } else {
              // No password update for existing users
              if (!user.stages.includes('EMAIL_VERIFIED')) {
                  user.stages = user.stages + ',EMAIL_VERIFIED';
              }
              await user.save();
          }
      }

      // Issue JWT on successful email verification
      const secret = process.env.JWT_SECRET;
      if (!secret) {
          return statusResponse.fail(res, 'JWT secret not configured', 500);
      }

      const userId = String(user._id);
      const token = jwt.sign(
          { user_id: userId, email: user.email, phoneNumber: user.phoneNumber },
          secret
      );

      return statusResponse.ok(
          res,
          'Email verified successfully',
          { token, userId, email: user.email, stages: user.stages },
          200
      );
    } catch (error) {
        return statusResponse.fail(res, 'Internal Server Error', 500);
    }
};

// Send phone number OTP (in-memory, no SMS sent)
export const sendPhoneNumberOtp = async (req: Request, res: Response) => {
    try {
        const { phoneNumber } = req.body as { phoneNumber?: string };
        if (!phoneNumber) {
            return statusResponse.fail(res, 'Phone number is required', 400);
        }
        const otp = generateOtp();
        setOtp(`phone:${phoneNumber}`, otp);
        // In real app, send OTP via SMS here
        return statusResponse.ok(res, 'OTP generated for phone', { phoneNumber, otp }, 200); // For dev, return OTP in response
    } catch (error) {
        return statusResponse.fail(res, 'Internal Server Error', 500);
    }
};

// Verify phone number OTP (in-memory)
export const verifyPhoneNumberOtp = async (req: Request, res: Response) => {
    try {
        const { phoneNumber, code } = req.body as { phoneNumber?: string; code?: string };
        if (!phoneNumber || !code) {
            return statusResponse.fail(res, 'Phone number and code are required', 400);
        }

        const isValid = verifyOtp(`phone:${phoneNumber}`, code);
        if (!isValid) {
            return statusResponse.fail(res, 'Invalid or expired code', 400);
        }

        let user;
        if (req.user?.user_id) {
            // Link phone number to the authenticated user
            const existingWithPhone = await UsersProfile.findOne({ phoneNumber });
            if (existingWithPhone && String(existingWithPhone._id) !== req.user.user_id) {
                return statusResponse.fail(res, 'Phone number already in use by another account', 409);
            }

            user = await UsersProfile.findById(req.user.user_id);
            if (!user) {
                return statusResponse.fail(res, 'Authenticated user not found', 404);
            }

            (user as any).phoneNumber = phoneNumber;
            const parts = new Set((user.stages || 'ACCOUNT_CREATED').split(',').filter(Boolean));
            parts.add('ACCOUNT_CREATED');
            parts.add('PHONE_NUMBER_VERIFIED');
            user.stages = Array.from(parts).join(',');
            await user.save();
        } else {
            // No token: create or fetch by phone number
            user = await UsersProfile.findOne({ phoneNumber });
            if (!user) {
                user = new UsersProfile({
                    phoneNumber,
                    stages: 'ACCOUNT_CREATED,PHONE_NUMBER_VERIFIED'
                });
                await user.save();
                await UserProfileExtended.create({ userId: user._id });
            } else {
                if (!user.stages.includes('PHONE_NUMBER_VERIFIED')) {
                    user.stages = user.stages + ',PHONE_NUMBER_VERIFIED';
                    await user.save();
                }
            }
        }

        // Issue JWT on successful phone verification
        const secret = process.env.JWT_SECRET;
        if (!secret) {
            return statusResponse.fail(res, 'JWT secret not configured', 500);
        }

        const userId = String(user._id);
        const token = jwt.sign(
            { user_id: userId, email: user.email, phoneNumber: user.phoneNumber },
            secret
        );

        return statusResponse.ok(res, 'Phone number verified successfully', { token, userId, phoneNumber, stages: user.stages }, 200);
    } catch (error) {
        return statusResponse.fail(res, 'Internal Server Error', 500);
    }
};

