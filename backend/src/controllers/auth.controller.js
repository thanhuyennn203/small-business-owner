import * as authService from '../services/auth.service.js';
import { success } from '../utils/response.js';

export const register = async (req, res, next) => {
  try {
    const user = await authService.register(req.body);
    success(res, {
      status: 201,
      message: 'Registered successfully',
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const result = await authService.login(req.body);
    success(res, { message: 'Login successful', data: result });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const profile = await authService.getProfile(req.user.id);
    success(res, { data: profile });
  } catch (error) {
    next(error);
  }
};

export const updateMe = async (req, res, next) => {
  try {
    const profile = await authService.updateProfile(req.user.id, req.body);
    success(res, {
      message: 'Profile updated successfully',
      data: profile,
    });
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    await authService.changePassword(req.user.id, req.body);
    success(res, {
      message: 'Password changed successfully',
      data: null,
    });
  } catch (error) {
    next(error);
  }
};
