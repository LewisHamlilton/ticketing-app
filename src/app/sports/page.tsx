import { EventCategoryList } from "@/features/events/category-list";
export default function Page({ searchParams }: PageProps<"/sports">) {
  return <EventCategoryList category="SPORTS" searchParams={searchParams} />;
}
