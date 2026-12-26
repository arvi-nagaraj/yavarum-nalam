// Makes a photo small enough to send. Drawing it again also leaves out hidden details, such as
// the place where it was taken.

// Large enough for small print on a full page.
const LONGEST_SIDE_PIXELS = 2_200;
const JPEG_QUALITY = 0.85;

/** Gives null when the browser can't open the file as a photo. */
export async function shrinkPhoto(file: File): Promise<Blob | null> {
  try {
    const photo = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, LONGEST_SIDE_PIXELS / Math.max(photo.width, photo.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(photo.width * scale);
    canvas.height = Math.round(photo.height * scale);
    canvas.getContext("2d")?.drawImage(photo, 0, 0, canvas.width, canvas.height);
    photo.close();

    return await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
  } catch {
    return null;
  }
}
