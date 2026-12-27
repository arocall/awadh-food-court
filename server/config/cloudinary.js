import { v2 as cloudinary } from 'cloudinary';
import { env, isCloudinaryConfigured } from './env.js';

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

/**
 * Upload an in-memory image Buffer to Cloudinary free tier with automatic
 * format/quality optimization and max dimensions cap.
 */
export function uploadImageBuffer(buffer, subfolder = 'general') {
  if (!isCloudinaryConfigured()) {
    const err = new Error(
      'Cloudinary is not configured yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to your environment variables.'
    );
    err.statusCode = 503;
    return Promise.reject(err);
  }

  const folder = `${env.cloudinary.folder}/${subfolder}`;

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [
          { width: 1400, height: 1400, crop: 'limit' },
          { quality: 'auto:good', fetch_format: 'auto' },
        ],
      },
      (error, result) => {
        if (error) {
          const uploadErr = new Error(error.message || 'Image upload failed');
          uploadErr.statusCode = 502;
          return reject(uploadErr);
        }
        resolve({
          imageUrl: result.secure_url,
          imagePublicId: result.public_id,
        });
      }
    );

    stream.end(buffer);
  });
}

/**
 * Safely delete an existing Cloudinary asset by public_id.
 * Swallows errors so database cleanup still succeeds.
 */
export async function deleteImage(publicId) {
  if (!publicId || !isCloudinaryConfigured()) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  } catch (err) {
    console.warn(`[CLOUDINARY WARN] Could not delete asset "${publicId}":`, err.message);
  }
}

export async function deleteManyImages(publicIds = []) {
  const uniqueIds = [...new Set(publicIds.filter(Boolean))];
  if (!uniqueIds.length || !isCloudinaryConfigured()) return;
  await Promise.allSettled(uniqueIds.map((id) => deleteImage(id)));
}
