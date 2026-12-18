import { EventCategoryList } from "@/features/events/category-list";
export default function Page({ searchParams }: PageProps<"/concerts">) {
  return <EventCategoryList category="CONCERT" searchParams={searchParams} />;
}
