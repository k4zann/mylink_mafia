import {
  CoffeeIcon,
  FlagIcon,
  HouseIcon,
  type LucideIcon,
  SquareParkingIcon,
  TreePineIcon,
  UmbrellaIcon,
  UsersIcon,
} from "lucide-react";
import type { PlaceKey } from "../scene/types";

export const PLACES: Record<
  PlaceKey,
  { name: string; about: string; icon: LucideIcon }
> = {
  square: {
    name: "Площадь",
    about: "Здесь собираются на праздники и отвечают на вопрос дня.",
    icon: FlagIcon,
  },
  cafe: {
    name: "Кафе",
    about: "Сюда приходят на перерыв и на кофе с коллегой.",
    icon: CoffeeIcon,
  },
  park: {
    name: "Парк",
    about: "Здесь гуляют те, кто сейчас вне офиса.",
    icon: TreePineIcon,
  },
  homes: {
    name: "Дома",
    about: "Отсюда работают те, кто сегодня на удалёнке.",
    icon: HouseIcon,
  },
  lake: {
    name: "Озеро",
    about: "Здесь отдыхают те, кто в отпуске.",
    icon: UmbrellaIcon,
  },
  parking: {
    name: "Парковка",
    about: "Здесь стоят машины сотрудников.",
    icon: SquareParkingIcon,
  },
  new_district: {
    name: "Новый район",
    about: "Он откроется, когда в компании будет достаточно людей.",
    icon: UsersIcon,
  },
};
