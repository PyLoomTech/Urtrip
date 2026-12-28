const EXTENSION_BY_MIME: Record<string, readonly string[]> = {
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
  "image/avif": ["avif"],
  "video/mp4": ["mp4"],
};

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export type UploadValidationResult =
  | { ok: true; mimeType: string; extension: string }
  | { ok: false; error: string };

/**
 * Inspects binary magic-byte signatures rather than trusting client-supplied
 * MIME headers or filenames, blocking disguised scripts/HTML/executables.
 */
export function detectSignatureMime(bytes: Uint8Array): string | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  // ISO Base Media File Format (AVIF / MP4): bytes 4..7 === "ftyp"
  if (
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70
  ) {
    const brand = String.fromCharCode(
      bytes[8],
      bytes[9],
      bytes[10],
      bytes[11]
    );
    if (brand === "avif" || brand === "avis") {
      return "image/avif";
    }
    return "video/mp4";
  }

  return null;
}

export function validateUploadBinary(
  buffer: Buffer,
  declaredMime: string,
  originalFilename: string
): UploadValidationResult {
  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      error: "File size must be between 1 byte and 10 MB.",
    };
  }

  const allowedExts = EXTENSION_BY_MIME[declaredMime];
  if (!allowedExts) {
    return {
      ok: false,
      error: "Unsupported file type. Allowed: JPEG, PNG, WebP, AVIF, MP4.",
    };
  }

  const ext = originalFilename.split(".").pop()?.toLowerCase() ?? "";
  if (!allowedExts.includes(ext)) {
    return {
      ok: false,
      error: "File extension does not match the declared media type.",
    };
  }

  const detectedMime = detectSignatureMime(new Uint8Array(buffer.subarray(0, 16)));
  if (!detectedMime || detectedMime !== declaredMime) {
    return {
      ok: false,
      error:
        "File content signature does not match an allowed image or MP4 format.",
    };
  }

  return { ok: true, mimeType: detectedMime, extension: allowedExts[0] };
}
