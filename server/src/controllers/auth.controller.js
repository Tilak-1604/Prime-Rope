import { z } from 'zod';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createAuthToken,
  verifyAdminCredentials,
} from '../utils/auth.js';

const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
});

export const login = asyncHandler(async (req, res) => {
  const { username, password } = loginSchema.parse(req.body);

  if (!verifyAdminCredentials(username, password)) {
    throw new ApiError(401, 'Invalid username or password');
  }

  const token = createAuthToken(username);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        token,
        user: { username },
      },
      'Signed in successfully'
    )
  );
});

export const getMe = asyncHandler(async (req, res) => {
  res
    .status(200)
    .json(new ApiResponse(200, { user: req.user }, 'Authenticated'));
});

export const logout = asyncHandler(async (_req, res) => {
  res
    .status(200)
    .json(new ApiResponse(200, null, 'Signed out successfully'));
});
