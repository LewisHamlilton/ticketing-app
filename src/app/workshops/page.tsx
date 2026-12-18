import { EventCategoryList } from "@/features/events/category-list";
export default function Page({ searchParams }: PageProps<"/workshops">) {
  return <EventCategoryList category="WORKSHOP" searchParams={searchParams} />;
}
