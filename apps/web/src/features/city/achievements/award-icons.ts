import {
  AwardIcon,
  CakeIcon,
  CalendarHeartIcon,
  GraduationCapIcon,
  HeartHandshakeIcon,
  IdCardLanyardIcon,
  LightbulbIcon,
  type LucideIcon,
  MedalIcon,
  PuzzleIcon,
  RocketIcon,
  SchoolIcon,
  TrophyIcon,
  UsersRoundIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  record_year: TrophyIcon,
  seven_years: CakeIcon,
  fifty_people: UsersRoundIcon,
  team_spirit: HeartHandshakeIcon,
  project_done: RocketIcon,
  best_idea: LightbulbIcon,
  learning_champions: SchoolIcon,
  best_cooperation: PuzzleIcon,
  first_day: IdCardLanyardIcon,
  year_together: CalendarHeartIcon,
  learning_master: GraduationCapIcon,
  project_hero: MedalIcon,
};

export const awardIcon = (key: string) => ICONS[key] ?? AwardIcon;
