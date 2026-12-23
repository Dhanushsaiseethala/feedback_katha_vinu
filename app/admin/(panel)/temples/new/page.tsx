import { TempleForm } from "@/components/admin/TempleForm";

export default function NewTemplePage() {
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold text-kumkum">Add a temple</h1>
      <TempleForm
        initial={{
          slug: "",
          nameEn: "",
          nameTe: "",
          linesEn: [],
          linesTe: [],
          youtube: "",
          intervalSeconds: 30,
          status: "HIDDEN",
          sortOrder: 100,
        }}
      />
      <p className="mt-3 text-sm">New temples start hidden and marked “Needs review”. Add questions, preview, then show the temple.</p>
    </>
  );
}
