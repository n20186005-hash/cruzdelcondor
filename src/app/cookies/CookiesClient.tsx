"use client";
import AnalyticsChoice from "@/components/AnalyticsChoice";

export default function CookiesClient() {
  return (
    <main className="mx-auto max-w-3xl p-4 sm:p-8">
      <AnalyticsChoice preferences />
    </main>
  );
}
