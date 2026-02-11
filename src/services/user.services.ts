import type { Request, Response } from 'express';
import { UsersProfile, type IUsers } from '../models/users.models.js';
import { UserProfileExtended } from '../models/user_extended.models.js';
import { statusResponse } from '../utils/response.utils.js';

// Dedicated type for onboarding payload
export type OnBoardingType = {
  userId?: string;
  businessName?: string;
  businessType?: string;
  phoneNumber?: string;
  enableBiometric?: boolean;
  gstin?: string;
  officeAddress?: string;
  city?: string;
  state?: string;
  pinCode?: string;
};

// Get authenticated user's full profile (core + extended)
export const getMyProfile = async (req: Request, res: Response) => {
  try {
    const userId = (req.user as any)?.user_id as string | undefined;
    if (!userId) {
      return statusResponse.fail(res, 'Unauthorized', 401);
    }

    const user = await UsersProfile.findById(userId)
      .select('-password')
      .populate('extended');
    if (!user) {
      return statusResponse.fail(res, 'User not found', 404);
    }

    return statusResponse.ok(res, 'User profile fetched successfully', { user }, 200);
  } catch (error) {
    return statusResponse.fail(res, 'Internal Server Error', 500);
  }
};

export const isUserExist = async (req: Request, res: Response) => {
  try {
    const { email, phoneNumber } = req.body as { email?: string; phoneNumber?: string };

    console.log(`[isUserExist] Received payload: email=${email}, phoneNumber=${phoneNumber}`);

    if (!email && !phoneNumber) {
      return statusResponse.fail(res, 'Email or phoneNumber is required', 400);
    }

    let user: IUsers | null = null;
    if (phoneNumber) {
      user = await UsersProfile.findOne({ phoneNumber });
    } else if (email) {
      user = await UsersProfile.findOne({ email });
    }

    if (!user) {
      return statusResponse.fail(res, 'User not found', 404);
    }

    return statusResponse.ok(res, 'User found', { userId: user._id }, 200);
  } catch (error) {
    return statusResponse.fail(res, 'Internal Server Error', 500);
  }
};

// Onboarding API: updates core user fields and extended profile
export const onboarding = async (req: Request, res: Response) => {
  try {
    const {
      businessName,
      businessType,
      phoneNumber,
      enableBiometric,
      gstin,
      officeAddress,
      city,
      state,
      pinCode,
    } = req.body as OnBoardingType;

    // Get userId from JWT middleware context
    const userId = (req.user as any)?.user_id as string | undefined;
    if (!userId) {
      return statusResponse.fail(res, 'Unauthorized', 401);
    }

    const updateData: any = { businessName, businessType, phoneNumber };

    const user = await UsersProfile.findByIdAndUpdate(
      userId,
      { $set: updateData },
      { new: true }
    );

    // Update stages to include ONBOARDING_COMPLETED
    if (user && !user.stages.includes('ONBOARDING_COMPLETED')) {
      user.stages = user.stages + ',ONBOARDING_COMPLETED';
      await user.save();
    }

    // Update or create extended profile data
    await UserProfileExtended.findOneAndUpdate(
      { userId },
      { $set: { enableBiometric, gstin, officeAddress, city, state, pinCode } },
      { upsert: true, new: true }
    );

    return statusResponse.ok(res, 'Onboarding data saved', { userId }, 200);
  } catch (error) {
    return statusResponse.fail(res, 'Internal Server Error', 500);
  }
};