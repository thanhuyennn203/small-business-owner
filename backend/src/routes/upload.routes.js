import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import { uploadImage } from '../middlewares/upload.middleware.js';
import { createUpload } from '../controllers/upload.controller.js';

const router = Router();

router.use(authenticate);

router.post('/', uploadImage, createUpload);

export default router;
