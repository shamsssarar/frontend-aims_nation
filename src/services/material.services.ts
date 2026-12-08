// src/services/material.services.ts
import { httpClient } from "@/lib/axios/httpClient";
import { CourseMaterial } from "@/types/material.types";

export const MATERIAL_MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MATERIAL_ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];
export const MATERIAL_ALLOWED_EXTENSIONS = [
  ".pdf",
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
];

export function validateMaterialFile(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  const hasValidExt = MATERIAL_ALLOWED_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext),
  );
  const hasValidMime =
    !file.type || MATERIAL_ALLOWED_MIME_TYPES.includes(file.type);

  if (!hasValidExt || !hasValidMime) {
    return "Invalid file type. Allowed formats: PDF, JPG, JPEG, PNG, or WEBP.";
  }

  if (file.size > MATERIAL_MAX_SIZE_BYTES) {
    return "File exceeds the 10 MB maximum upload limit.";
  }

  return null;
}

export const materialService = {
  getCourseMaterials: async (courseId: string) => {
    return httpClient.get<CourseMaterial[]>(`/api/v1/materials/${courseId}`);
  },

  uploadMaterial: async (formData: FormData) => {
    // Uses httpClient with native FormData support (respects NEXT_PUBLIC_API_BASE_URL + unified ApiError)
    return httpClient.post<CourseMaterial>("/api/v1/materials", formData);
  },

  deleteMaterial: async (id: string) => {
    return httpClient.delete(`/api/v1/materials/${id}`);
  },
};
