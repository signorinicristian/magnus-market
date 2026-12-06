"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";

export type UploadedImage = {
  url: string;
  publicId: string;
};

type UploadSignature = {
  signature: string;
  timestamp: number;
  apiKey: string;
  cloudName: string;
  folder: string;
};

type ImageUploaderProps = {
  max: number;
  value: UploadedImage[];
  onChange: (images: UploadedImage[]) => void;
};

type UploadingImage = {
  name: string;
  previewUrl: string;
  progress: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isUploadSignature(value: unknown): value is UploadSignature {
  return (
    isRecord(value) &&
    typeof value.signature === "string" &&
    typeof value.timestamp === "number" &&
    typeof value.apiKey === "string" &&
    typeof value.cloudName === "string" &&
    typeof value.folder === "string"
  );
}

function responseMessage(value: unknown, fallback: string): string {
  return isRecord(value) && typeof value.message === "string"
    ? value.message
    : fallback;
}

async function requestSignature(): Promise<UploadSignature> {
  let response: Response;
  try {
    response = await fetch("/api/upload/sign", { method: "POST" });
  } catch {
    throw new Error("No se pudo conectar con el servicio de imágenes.");
  }

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error("El servicio de imágenes devolvió una respuesta inválida.");
  }

  if (!response.ok || !isUploadSignature(result)) {
    throw new Error(
      responseMessage(result, "No se pudo preparar la subida de la imagen."),
    );
  }

  return result;
}

function uploadToCloudinary(
  file: File,
  signature: UploadSignature,
  onProgress: (progress: number) => void,
): Promise<UploadedImage> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("api_key", signature.apiKey);
    formData.append("timestamp", String(signature.timestamp));
    formData.append("folder", signature.folder);
    formData.append("signature", signature.signature);

    const request = new XMLHttpRequest();
    request.open(
      "POST",
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(signature.cloudName)}/image/upload`,
    );
    request.timeout = 120_000;
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    request.onload = () => {
      let result: unknown;

      try {
        result = JSON.parse(request.responseText);
      } catch {
        reject(new Error("Cloudinary devolvió una respuesta inválida."));
        return;
      }

      if (
        request.status < 200 ||
        request.status >= 300 ||
        !isRecord(result) ||
        typeof result.secure_url !== "string" ||
        typeof result.public_id !== "string"
      ) {
        reject(
          new Error(
            "No se pudo subir la imagen. Revisa el archivo e inténtalo nuevamente.",
          ),
        );
        return;
      }

      resolve({ url: result.secure_url, publicId: result.public_id });
    };
    request.onerror = () => {
      reject(new Error("Error de conexión al subir la imagen."));
    };
    request.ontimeout = () => {
      reject(new Error("La subida tardó demasiado. Inténtalo nuevamente."));
    };
    request.send(formData);
  });
}

export default function ImageUploader({
  max,
  value,
  onChange,
}: ImageUploaderProps) {
  const [uploadingImage, setUploadingImage] = useState<UploadingImage | null>(
    null,
  );
  const [isUploading, setIsUploading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    return () => {
      if (uploadingImage?.previewUrl) {
        URL.revokeObjectURL(uploadingImage.previewUrl);
      }
    };
  }, [uploadingImage?.previewUrl]);

  async function handleFileSelection(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const selectedFiles = Array.from(input.files ?? []);
    input.value = "";

    if (selectedFiles.length === 0) {
      return;
    }

    const nextErrors: string[] = [];
    const allowedTypes = new Set([
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/webp",
    ]);
    const acceptedFiles: File[] = [];
    const availableSlots = Math.max(0, max - value.length);

    for (const file of selectedFiles) {
      if (!allowedTypes.has(file.type)) {
        nextErrors.push(`${file.name}: usa una imagen JPG, PNG o WEBP.`);
      } else if (file.size > 5 * 1024 * 1024) {
        nextErrors.push(`${file.name}: el tamaño máximo es 5 MB.`);
      } else if (acceptedFiles.length >= availableSlots) {
        nextErrors.push(`Puedes subir hasta ${max} imagen${max === 1 ? "" : "es"}.`);
      } else {
        acceptedFiles.push(file);
      }
    }

    setErrors(nextErrors);
    if (acceptedFiles.length === 0) {
      return;
    }

    setIsUploading(true);
    let nextImages = [...value];

    for (const file of acceptedFiles) {
      const previewUrl = URL.createObjectURL(file);
      setUploadingImage({ name: file.name, previewUrl, progress: 0 });

      try {
        const signature = await requestSignature();
        const uploadedImage = await uploadToCloudinary(
          file,
          signature,
          (progress) => {
            setUploadingImage((current) =>
              current?.previewUrl === previewUrl
                ? { ...current, progress }
                : current,
            );
          },
        );

        nextImages = [...nextImages, uploadedImage];
        onChange(nextImages);
      } catch (error) {
        nextErrors.push(
          error instanceof Error
            ? `${file.name}: ${error.message}`
            : `${file.name}: no se pudo subir la imagen.`,
        );
      } finally {
        setUploadingImage(null);
      }
    }

    setIsUploading(false);
    setErrors(nextErrors);
  }

  function makeMain(index: number) {
    if (index === 0 || isUploading) {
      return;
    }

    onChange([value[index], ...value.filter((_, imageIndex) => imageIndex !== index)]);
  }

  function removeImage(index: number) {
    if (!isUploading) {
      onChange(value.filter((_, imageIndex) => imageIndex !== index));
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Input
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        disabled={isUploading || value.length >= max}
        label={`Imágenes (máximo ${max})`}
        multiple={max > 1}
        onChange={handleFileSelection}
        type="file"
      />
      {value.length > 0 || uploadingImage ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {value.map((image, index) => (
            <Card className="p-3" key={`${image.publicId}-${image.url}`}>
              <div
                aria-label={index === 0 ? "Imagen principal" : "Imagen"}
                className="aspect-square rounded-md bg-cover bg-center"
                role="img"
                style={{ backgroundImage: `url("${image.url}")` }}
              />
              <div className="mt-2 flex flex-wrap gap-2">
                {index === 0 ? (
                  <span className="self-center text-xs font-semibold text-purpura">
                    Principal
                  </span>
                ) : (
                  <Button
                    className="min-h-8 px-2 py-1 text-xs"
                    disabled={isUploading}
                    onClick={() => makeMain(index)}
                    variant="secondary"
                  >
                    Hacer principal
                  </Button>
                )}
                <Button
                  className="min-h-8 px-2 py-1 text-xs"
                  disabled={isUploading}
                  onClick={() => removeImage(index)}
                  variant="secondary"
                >
                  Quitar
                </Button>
              </div>
            </Card>
          ))}
          {uploadingImage ? (
            <Card className="p-3">
              <div
                aria-label={`Vista previa de ${uploadingImage.name}`}
                className="aspect-square rounded-md bg-cover bg-center"
                role="img"
                style={{ backgroundImage: `url("${uploadingImage.previewUrl}")` }}
              />
              <p className="mt-2 truncate text-sm">{uploadingImage.name}</p>
              <div
                aria-label={`Subida ${uploadingImage.progress}%`}
                aria-valuemax={100}
                aria-valuemin={0}
                aria-valuenow={uploadingImage.progress}
                className="mt-2 h-2 overflow-hidden rounded-full bg-marmol"
                role="progressbar"
              >
                <div
                  className="h-full bg-purpura transition-[width]"
                  style={{ width: `${uploadingImage.progress}%` }}
                />
              </div>
            </Card>
          ) : null}
        </div>
      ) : null}
      {errors.length > 0 ? (
        <ul className="list-inside list-disc text-sm text-pompeyano" role="alert">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
