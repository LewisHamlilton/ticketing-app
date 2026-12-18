import { EventCategoryList } from "@/features/events/category-list";
export default function Page({ searchParams }: PageProps<"/plays">) {
  return <EventCategoryList category="THEATRE" searchParams={searchParams} />;
}
