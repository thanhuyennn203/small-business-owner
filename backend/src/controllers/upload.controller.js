import * as uploadService from '../services/upload.service.js';
import { success } from '../utils/response.js';

export const createUpload = async (req, res, next) => {
  try {
    const data = await uploadService.upload({
      file: req.file,
      purpose: req.body?.purpose,
    });

    success(res, {
      status: 201,
      data,
    });
  } catch (error) {
    next(error);
  }
};
