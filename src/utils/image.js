const CLOUDINARY_FALLBACK = "https://res.cloudinary.com/demo/image/upload/v1625055000/sample.jpg"; // Placeholder example

/**
 * Ensures an image URL is returned, falling back to a CDN URL if the provided one is null or empty.
 * @param {string|null} url - The original image URL
 * @param {string} type - 'shop' | 'avatar' | 'service'
 * @returns {string} - The final image URL
 */
export const getImageUrl = (url, type = 'shop') => {
  if (url && (url.startsWith('http') || url.startsWith('/uploads/'))) {
    return url;
  }

  const fallbacks = {
    shop: "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?q=80&w=2074&auto=format&fit=crop",
    avatar: "https://ui-avatars.com/api/?name=User&background=random",
    service: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?q=80&w=2070&auto=format&fit=crop"
  };

  return fallbacks[type] || CLOUDINARY_FALLBACK;
};
