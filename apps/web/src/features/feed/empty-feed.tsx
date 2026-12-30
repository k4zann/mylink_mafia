import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";

export function EmptyFeed() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>Видео пока нет</EmptyTitle>
        <EmptyDescription>Лента ещё не готова.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
