"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type FollowResponse = {
  following: boolean;
  followersCount: number;
};

function isFollowResponse(value: unknown): value is FollowResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    "following" in value &&
    typeof value.following === "boolean" &&
    "followersCount" in value &&
    typeof value.followersCount === "number"
  );
}

type FollowButtonProps = {
  storeId: string;
  initialFollowing: boolean;
  initialCount: number;
  isLoggedIn: boolean;
};

export default function FollowButton({
  storeId,
  initialFollowing,
  initialCount,
  isLoggedIn,
}: FollowButtonProps) {
  const router = useRouter();
  const [following, setFollowing] = useState(initialFollowing);
  const [followersCount, setFollowersCount] = useState(initialCount);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState("");

  async function toggleFollow() {
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }

    if (isUpdating) {
      return;
    }

    const previousFollowing = following;
    const previousCount = followersCount;
    const nextFollowing = !previousFollowing;

    setError("");
    setFollowing(nextFollowing);
    setFollowersCount(Math.max(0, previousCount + (nextFollowing ? 1 : -1)));
    setIsUpdating(true);

    try {
      const response = await fetch(`/api/stores/${storeId}/follow`, {
        method: nextFollowing ? "POST" : "DELETE",
      });
      const result: unknown = await response.json();

      if (!response.ok || !isFollowResponse(result)) {
        throw new Error("Unable to update store follow.");
      }

      setFollowing(result.following);
      setFollowersCount(result.followersCount);
    } catch {
      setFollowing(previousFollowing);
      setFollowersCount(previousCount);
      setError("No se pudo actualizar el seguimiento. Inténtalo nuevamente.");
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        aria-pressed={following}
        className="rounded-lg border border-oro bg-purpura px-5 py-2.5 text-sm font-semibold text-marmol transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isUpdating}
        onClick={toggleFollow}
        type="button"
      >
        {following ? "Siguiendo" : "Seguir tienda"}
      </button>
      <span aria-live="polite" className="text-sm text-carbon/75">
        {followersCount} seguidores
      </span>
      {error ? (
        <p className="text-sm text-pompeyano" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
