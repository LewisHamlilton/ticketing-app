import { EventCategoryList } from "@/features/events/category-list";
export default function Page({ searchParams }: PageProps<"/comedy">) {
  return <EventCategoryList category="COMEDY" searchParams={searchParams} />;
}
