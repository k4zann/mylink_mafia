import {
  CircleQuestionMarkIcon,
  CoffeeIcon,
  type LucideIcon,
  WrenchIcon,
} from "lucide-react";
import type { QuestKey } from "../api";

export const QUEST_ICONS: Record<QuestKey, LucideIcon> = {
  coffee: CoffeeIcon,
  question: CircleQuestionMarkIcon,
  role: WrenchIcon,
};
