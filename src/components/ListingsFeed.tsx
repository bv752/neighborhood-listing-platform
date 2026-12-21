"use client";

import { useEffect, useState } from "react";
import { PropertyCard } from "./PropertyCard";

interface ApiListing {
  id: string;
  title: string;
  street_address: string;
  city: string;
  state: string;
  zip_code: string;
  property_type: string;
  price: number | string;
  bedrooms: number;
  bathrooms: number | string;
  square_feet: number;
  amenities: string[];
  image_url: string;
  image_alt: string;
}

interface ListingsApiResponse {
  listings?: ApiListing[];
  error?: string;
}

export function ListingsFeed() {
  const [listings, setListings] = useState<ApiListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function fetchListings() {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch("/api/listings");
        if (!res.ok) throw new Error("Failed to fetch listings");
        const json: ListingsApiResponse = await res.json();
        if (active) setListings(json.listings ?? []);
      } catch {
        if (active) {
          setError("Could not load neighborhood listings. Please try again shortly.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchListings();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-80 rounded-xl bg-gray-100 dark:bg-gray-800 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="border border-red-300 bg-red-50 text-red-900 p-4 rounded-xl"
      >
        {error}
      </div>
    );
  }

  if (listings.length === 0) {
    return (
      <div
        role="status"
        className="border rounded-xl p-8 text-center text-gray-600"
      >
        No approved neighborhood listings match your current filters.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {listings.map((item) => (
        <PropertyCard
          key={item.id}
          property={{
            id: item.id,
            title: item.title,
            address: `${item.street_address}, ${item.city}, ${item.state} ${item.zip_code}`,
            price: Number(item.price),
            bedrooms: item.bedrooms,
            bathrooms: Number(item.bathrooms),
            squareFeet: item.square_feet,
            imageUrl: item.image_url,
            imageAlt: item.image_alt,
          }}
        />
      ))}
    </div>
  );
}