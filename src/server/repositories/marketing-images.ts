import "server-only";
import { createClient } from "@/lib/supabase/server";
import { authConfigured } from "@/lib/supabase/config";
import { publicReadClient } from "@/lib/supabase/public-read";
export type MarketingImage = { id: string; path: string; label: string };
export async function getMarketingImages(): Promise<MarketingImage[]> {
  if (!authConfigured()) return [];
  const db = await createClient();
  const { data, error } = await db
    .from("marketing_images")
    .select("id,label")
    .order("created_at", { ascending: false })
    .abortSignal(AbortSignal.timeout(5000));
  if (error) throw Error("Marketing gallery unavailable");
  return (data || []).map((m) => ({ id: m.id, path: `/api/marketing-images/${m.id}`, label: m.label }));
}
export async function getEditorMarketingImages() {
  try {
    return await getMarketingImages();
  } catch {
    console.error("catalogue_marketing_gallery_unavailable");
    return [];
  }
}
export async function getHomepageImage() {
  if (!authConfigured()) return "/images/study-together.webp";
  const db = publicReadClient("homepage-image");
  const { data } = await db.from("site_presentation").select("hero_image").eq("id", true).maybeSingle();
  // The single config row can be absent on a freshly wiped database; fall back to the shipped asset.
  return (data?.hero_image as string) || "/images/study-together.webp";
}
