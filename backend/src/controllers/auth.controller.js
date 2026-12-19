import * as authService from "../services/auth.service.js";
import { success } from "../utils/response.js";

export const register = async (req, res, next) => {
  try {
    const user = await authService.register(req.body);
    success(res, {
      status: 201,
      message: "Registered successfully",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};


export const login = async (req, res, next) => {
  try {
    const result = await authService.login(req.body);
    success(res, { message: "Login successful", data: result });
  } catch (error) {
    next(error);
  }
};
