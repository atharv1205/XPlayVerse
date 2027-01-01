import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { httpError } from '../utils/httpError.js';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    /^image\/(png|jpeg|webp|gif|avif)$/.test(file.mimetype)
      ? cb(null, true)
      : cb(httpError(400, 'Only PNG, JPEG, WebP, GIF or AVIF images are allowed')),
});

// Sends the image to Cloudinary and returns its URL. Controllers call it after the other
// fields are valid, so rejected requests never leave files behind.
export const uploadImage = async (file) => {
  if (!file) return null;
  if (!process.env.CLOUDINARY_CLOUD_NAME) {
    throw httpError(503, 'Image uploads are not available right now');
  }

  try {
    return await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'xplayverse', resource_type: 'image' },
        (error, result) => (error ? reject(error) : resolve(result.secure_url))
      );

      stream.end(file.buffer);
    });
  } catch (err) {
    console.error('Cloudinary upload error:', err.message);
    throw httpError(502, 'Could not upload the image');
  }
};
