"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import ImageUploader, {
  type UploadedImage,
} from "@/components/seller/ImageUploader";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";

type ProductCategory = {
  id: string;
  name: string;
};

export type EditableProduct = {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  categoryId: string;
  active: boolean;
  images: UploadedImage[];
};

type ProductFormProps = {
  categories: ProductCategory[];
  product?: EditableProduct;
};

function getResponseMessage(value: unknown): string | null {
  if (
    typeof value === "object" &&
    value !== null &&
    "message" in value &&
    typeof value.message === "string"
  ) {
    return value.message;
  }
  return null;
}

export default function ProductForm({
  categories,
  product,
}: ProductFormProps) {
  const router = useRouter();
  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [price, setPrice] = useState(
    product ? product.price.toFixed(2) : "",
  );
  const [stock, setStock] = useState(
    product ? String(product.stock) : "0",
  );
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? "");
  const [active, setActive] = useState(product?.active ?? true);
  const [images, setImages] = useState<UploadedImage[]>(
    product?.images ?? [],
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    const parsedPrice = Number(price);
    const parsedStock = Number(stock);

    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0 || parsedPrice > 99999999.99) {
      setError("Ingresa un precio mayor a cero y de hasta $99.999.999,99.");
      return;
    }

    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      setError("El stock debe ser un número entero igual o mayor que cero.");
      return;
    }

    if (!categoryId) {
      setError("Selecciona una categoría.");
      return;
    }

    if (images.length < 1 || images.length > 6) {
      setError("Agrega entre 1 y 6 imágenes al producto.");
      return;
    }

    setIsSaving(true);

    try {
      const response = await fetch(
        product ? `/api/products/${product.id}` : "/api/products",
        {
          method: product ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            description: description.trim(),
            price: parsedPrice,
            stock: parsedStock,
            categoryId,
            active,
            images,
          }),
        },
      );
      const result: unknown = await response.json();

      if (!response.ok) {
        setError(
          getResponseMessage(result) ??
            "No se pudo guardar el producto. Revisa los datos e inténtalo nuevamente.",
        );
        return;
      }

      const responseNotice = getResponseMessage(result);
      if (responseNotice) {
        setNotice(responseNotice);
        router.refresh();
        return;
      }

      router.push("/seller/products");
      router.refresh();
    } catch {
      setError("Ocurrió un error de conexión. Inténtalo nuevamente.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card className="mx-auto w-full max-w-3xl bg-marmol">
      <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
        <Input
          label="Nombre"
          maxLength={120}
          minLength={3}
          onChange={(event) => setName(event.currentTarget.value)}
          required
          value={name}
        />
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-carbon" htmlFor="product-description">
            Descripción
          </label>
          <textarea
            className="min-h-36 rounded-lg border border-travertino bg-marmol px-3 py-2 text-carbon outline-none transition focus:border-oro focus:ring-2 focus:ring-oro/30"
            id="product-description"
            maxLength={5000}
            minLength={10}
            onChange={(event) => setDescription(event.currentTarget.value)}
            required
            value={description}
          />
          <span className="text-right text-xs text-carbon/70">
            {description.length}/5000
          </span>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Input
            label="Precio (ARS)"
            max={99999999.99}
            min={0.01}
            onChange={(event) => setPrice(event.currentTarget.value)}
            required
            step="0.01"
            type="number"
            value={price}
          />
          <Input
            label="Stock"
            min={0}
            onChange={(event) => setStock(event.currentTarget.value)}
            required
            step={1}
            type="number"
            value={stock}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-carbon" htmlFor="product-category">
            Categoría
          </label>
          <select
            className="min-h-10 rounded-lg border border-travertino bg-marmol px-3 py-2 text-carbon outline-none transition focus:border-oro focus:ring-2 focus:ring-oro/30"
            id="product-category"
            onChange={(event) => setCategoryId(event.currentTarget.value)}
            required
            value={categoryId}
          >
            <option value="">Selecciona una categoría</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          {categories.length === 0 ? (
            <p className="text-sm text-pompeyano">
              No hay categorías disponibles. Contacta al administrador.
            </p>
          ) : null}
        </div>
        <label className="flex items-center gap-2 text-sm font-medium text-carbon">
          <input
            checked={active}
            className="size-4 accent-purpura"
            onChange={(event) => setActive(event.currentTarget.checked)}
            type="checkbox"
          />
          Producto activo
        </label>
        <ImageUploader max={6} onChange={setImages} value={images} />
        {error ? (
          <p className="text-sm text-pompeyano" role="alert">
            {error}
          </p>
        ) : null}
        {notice ? (
          <p className="text-sm text-purpura" role="status">
            {notice}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <Button disabled={isSaving || categories.length === 0} type="submit">
            {isSaving
              ? "Guardando..."
              : product
                ? "Guardar cambios"
                : "Crear producto"}
          </Button>
          <Button
            disabled={isSaving}
            href="/seller/products"
            variant="secondary"
          >
            Cancelar
          </Button>
        </div>
      </form>
    </Card>
  );
}
