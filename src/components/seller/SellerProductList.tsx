"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Modal from "@/components/ui/Modal";
import type { UploadedImage } from "@/components/seller/ImageUploader";

export type SellerProduct = {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  active: boolean;
  categoryId: string;
  categoryName: string;
  images: UploadedImage[];
};

type SellerProductListProps = {
  initialProducts: SellerProduct[];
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function readResponse(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new Error("El servidor devolvió una respuesta inválida.");
  }
}

const priceFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 2,
});

export default function SellerProductList({
  initialProducts,
}: SellerProductListProps) {
  const router = useRouter();
  const [products, setProducts] = useState(initialProducts);
  const [productToDelete, setProductToDelete] = useState<SellerProduct | null>(
    null,
  );
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function toggleActive(product: SellerProduct) {
    const nextActive = !product.active;
    setError("");
    setNotice("");
    setPendingId(product.id);

    try {
      const response = await fetch(`/api/products/${product.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: product.name,
          description: product.description,
          price: product.price,
          stock: product.stock,
          categoryId: product.categoryId,
          active: nextActive,
          images: product.images,
        }),
      });
      const result = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          getResponseMessage(result) ?? "No se pudo cambiar el estado del producto.",
        );
      }

      setProducts((current) =>
        current.map((item) =>
          item.id === product.id ? { ...item, active: nextActive } : item,
        ),
      );
      setNotice(
        getResponseMessage(result) ?? "El estado del producto se actualizó.",
      );
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "No se pudo cambiar el estado del producto.",
      );
    } finally {
      setPendingId(null);
    }
  }

  async function deleteProduct() {
    if (!productToDelete) {
      return;
    }

    setError("");
    setNotice("");
    setPendingId(productToDelete.id);

    try {
      const response = await fetch(`/api/products/${productToDelete.id}`, {
        method: "DELETE",
      });
      const result = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          getResponseMessage(result) ?? "No se pudo eliminar el producto.",
        );
      }

      if (isRecord(result) && result.deleted === false) {
        setProducts((current) =>
          current.map((item) =>
            item.id === productToDelete.id ? { ...item, active: false } : item,
          ),
        );
      } else {
        setProducts((current) =>
          current.filter((item) => item.id !== productToDelete.id),
        );
      }

      setNotice(
        getResponseMessage(result) ??
          (isRecord(result) && result.deleted === false
            ? "El producto se desactivó porque tiene pedidos asociados."
            : "El producto se eliminó."),
      );
      setProductToDelete(null);
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "No se pudo eliminar el producto.",
      );
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div className="space-y-5">
      {error ? (
        <p className="rounded-lg border border-pompeyano/40 bg-pompeyano/10 p-3 text-sm text-pompeyano" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="rounded-lg border border-oro/50 bg-travertino p-3 text-sm text-purpura" role="status">
          {notice}
        </p>
      ) : null}
      {products.length === 0 ? (
        <Card className="text-center">
          <p className="mb-4">Todavía no tienes productos publicados.</p>
          <Button href="/seller/products/new">Crear primer producto</Button>
        </Card>
      ) : (
        <div className="grid gap-4">
          {products.map((product) => (
            <Card className="bg-marmol" key={product.id}>
              <div className="flex flex-col gap-4 sm:flex-row">
                <div className="relative size-28 shrink-0 overflow-hidden rounded-lg bg-travertino">
                  {product.images[0] ? (
                    <Image
                      alt={product.name}
                      className="object-cover"
                      fill
                      sizes="112px"
                      src={product.images[0].url}
                    />
                  ) : (
                    <span className="flex size-full items-center justify-center text-xs text-carbon/70">
                      Sin imagen
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="font-display text-xl text-purpura">
                        {product.name}
                      </h2>
                      <p className="text-sm text-carbon/70">
                        {product.categoryName}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        product.active
                          ? "bg-green-100 text-green-800"
                          : "bg-carbon/10 text-carbon/70"
                      }`}
                    >
                      {product.active ? "Activo" : "Inactivo"}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                    <span className="font-semibold">
                      {priceFormatter.format(product.price)}
                    </span>
                    <span>Stock: {product.stock}</span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      className="min-h-9 px-3 py-1.5"
                      href={`/seller/products/${product.id}/edit`}
                      variant="secondary"
                    >
                      Editar
                    </Button>
                    <Button
                      className="min-h-9 px-3 py-1.5"
                      disabled={pendingId === product.id}
                      onClick={() => void toggleActive(product)}
                      variant="secondary"
                    >
                      {product.active ? "Desactivar" : "Activar"}
                    </Button>
                    <Button
                      className="min-h-9 border-pompeyano bg-pompeyano px-3 py-1.5 text-marmol hover:bg-pompeyano/90"
                      disabled={pendingId === product.id}
                      onClick={() => setProductToDelete(product)}
                    >
                      Eliminar
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal
        onClose={() => {
          if (pendingId === null) {
            setProductToDelete(null);
          }
        }}
        open={productToDelete !== null}
        title="Confirmar eliminación"
      >
        <div className="space-y-4">
          <p>
            ¿Quieres eliminar &quot;{productToDelete?.name}&quot;? Si tiene
            pedidos asociados, solo se desactivará.
          </p>
          <div className="flex justify-end gap-3">
            <Button
              disabled={pendingId !== null}
              onClick={() => setProductToDelete(null)}
              variant="secondary"
            >
              Cancelar
            </Button>
            <Button
              className="border-pompeyano bg-pompeyano text-marmol hover:bg-pompeyano/90"
              disabled={pendingId !== null}
              onClick={() => void deleteProduct()}
            >
              {pendingId === productToDelete?.id
                ? "Procesando..."
                : "Confirmar"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
