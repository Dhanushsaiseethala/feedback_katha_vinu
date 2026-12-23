import { notFound } from "next/navigation";
import { getTempleById } from "@/lib/temples";
import { TemplePage } from "@/components/visitor/TemplePage";

/** The visitor page exactly as visitors see it, even for hidden temples. Visits are not counted. */
export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const temple = await getTempleById((await params).id);
  if (!temple) notFound();
  return (
    <div className="-mx-4 -my-6">
      <TemplePage temple={temple} initialLang="en" preview />
    </div>
  );
}
