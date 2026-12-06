"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import ImageUploader, {
  type UploadedImage,
} from "@/components/seller/ImageUploader";

type EditableStore = {
  id: string;
  name: string;
  description: string | null;
  logoUrl: string | null;
};

type StoreFormProps = {
  store?: EditableStore;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getResponseMessage(value: unknown): string | null {
  return isRecord(value) && typeof value.message === "string"
    ? value.message
    : null;
}

function getStoreId(value: unknown): string | null {
  return isRecord(value) &&
    isRecord(value.store) &&
    typeof value.store.id === "string"
    ? value.store.id
    : null;
}

export default function StoreForm({ store }: StoreFormProps) {
  const router = useRouter();
  const [storeId, setStoreId] = useState<string | null>(store?.id ?? null);
  const [name, setName] = useState(store?.name ?? "");
  const [description, setDescription] = useState(store?.description ?? "");
  const [images, setImages] = useState<UploadedImage[]>(
    store?.logoUrl ? [{ url: store.logoUrl, publicId: "" }] : [],
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setIsSaving(true);

    const method = storeId ? "PUT" : "POST";
    const endpoint = storeId ? `/api/stores/${storeId}` : "/api/stores";
    const selectedImage = images[0];

    try {
      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description: description.trim() || null,
          logoUrl: selectedImage?.url ?? null,
          ...(selectedImage ? { logoPublicId: selectedImage.publicId } : {}),
        }),
      });
      const result: unknown = await response.json();

      if (!response.ok) {
        setError(
          getResponseMessage(result) ??
            "No se pudieron guardar los datos de la tienda.",
        );
        return;
      }

      if (!storeId) {
        const createdStoreId = getStoreId(result);
        if (!createdStoreId) {
          setError("La tienda se creó, pero no se recibió su identificador.");
          return;
        }

        setStoreId(createdStoreId);
        setSuccess(
          "Tienda creada. Ahora puedes subir el logo y guardar los cambios.",
        );
        return;
      }

      setSuccess("Los datos de la tienda se guardaron correctamente.");
      router.refresh();
    } catch {
      setError("Ocurrió un error de conexión. Inténtalo nuevamente.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card className="mx-auto w-full max-w-2xl bg-marmol">
      <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
        <Input
          autoComplete="organization"
          label="Nombre de la tienda"
          maxLength={60}
          minLength={3}
          onChange={(event) => setName(event.currentTarget.value)}
          required
          value={name}
        />
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-carbon" htmlFor="store-description">
            Descripción
          </label>
          <textarea
            className="min-h-28 rounded-lg border border-travertino bg-marmol px-3 py-2 text-carbon outline-none transition focus:border-oro focus:ring-2 focus:ring-oro/30"
            id="store-description"
            maxLength={500}
            onChange={(event) => setDescription(event.currentTarget.value)}
            value={description}
          />
          <span className="text-right text-xs text-carbon/70">
            {description.length}/500
          </span>
        </div>
        {storeId ? (
          <ImageUploader max={1} onChange={setImages} value={images} />
        ) : (
          <p className="rounded-lg border border-oro/50 bg-travertino p-3 text-sm text-carbon">
            Primero crea tu tienda; luego podrás subir el logo de forma segura.
          </p>
        )}
        {error ? (
          <p className="text-sm text-pompeyano" role="alert">
            {error}
          </p>
        ) : null}
        {success ? (
          <p className="text-sm text-purpura" role="status">
            {success}
          </p>
        ) : null}
        <Button disabled={isSaving} type="submit">
          {isSaving
            ? "Guardando..."
            : storeId
              ? "Guardar cambios"
              : "Crear tienda"}
        </Button>
      </form>
    </Card>
  );
}
