import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  requireStaff: vi.fn(),
  rpc: vi.fn(),
  remove: vi.fn(),
  revalidate: vi.fn(),
  updateTag: vi.fn(),
}));
vi.mock("@/lib/auth/session", () => ({ requireStaff: mocks.requireStaff }));
vi.mock("@/lib/supabase/admin", () => ({
  adminClient: () => ({
    storage: { from: () => ({ remove: mocks.remove }) },
  }),
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate, updateTag: mocks.updateTag }));
import { deleteScholarshipPackage } from "@/features/admin/scholarship-package-actions";
import { deletePromotion, savePromotion } from "@/features/admin/opportunity-actions";

const id = "80000000-0000-4000-8000-000000000001";
const form = () => {
  const fd = new FormData();
  fd.set("id", id);
  return fd;
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireStaff.mockResolvedValue({ db: { rpc: mocks.rpc }, user: {}, role: "admin" });
  mocks.rpc.mockResolvedValue({ data: null, error: null });
  mocks.remove.mockResolvedValue({ error: null });
});

it("deletes a package and its stored image", async () => {
  mocks.rpc.mockResolvedValue({ data: "image-1", error: null });
  expect(await deleteScholarshipPackage({}, form())).toEqual({ message: "Package deleted." });
  expect(mocks.rpc).toHaveBeenCalledWith("delete_scholarship_package", { p_id: id });
  expect(mocks.remove).toHaveBeenCalledWith(["image-1.webp"]);
});

it("keeps a package that an application already references", async () => {
  mocks.rpc.mockResolvedValue({ data: null, error: { code: "23503" } });
  expect(await deleteScholarshipPackage({}, form())).toEqual({
    error: "This package is attached to an application. Archive it instead of deleting.",
  });
  expect(mocks.remove).not.toHaveBeenCalled();
});

it("deletes a public promotion", async () => {
  expect(await deletePromotion({}, form())).toEqual({ message: "Programme deleted." });
  expect(mocks.rpc).toHaveBeenCalledWith("delete_study_promotion", { p_id: id });
  expect(mocks.updateTag).toHaveBeenCalledExactlyOnceWith("published-programmes");
});

it("expires published programme reads after an admin edit, including unpublishing", async () => {
  const fd = form();
  for (const [key, value] of Object.entries({
    title: "Test programme",
    destinations: "Canada",
    studyLevel: "Undergraduate",
    field: "Law",
    fundingType: "Partial",
    eligibility: "Example",
    image: "/images/study-1.webp",
  }))
    fd.set(key, value);
  mocks.rpc.mockResolvedValueOnce({ error: { message: "Failed" } });
  expect((await savePromotion({}, fd)).error).toBeTruthy();
  expect(mocks.updateTag).not.toHaveBeenCalled();
  expect((await savePromotion({}, fd)).message).toBeTruthy();
  expect(mocks.rpc).toHaveBeenCalledWith("save_study_promotion", {
    p_id: id,
    p_data: expect.objectContaining({ published: false }),
  });
  expect(mocks.updateTag).toHaveBeenCalledExactlyOnceWith("published-programmes");
});
