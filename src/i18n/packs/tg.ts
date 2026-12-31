import { TG_PART_1 } from './tg/part1';
import { TG_PART_2 } from './tg/part2';
import { TG_PART_3, TG_TEMPLATES } from './tg/part3';

export const TG_PACK = {
  staticValues: [...TG_PART_1, ...TG_PART_2, ...TG_PART_3] as readonly string[],
  templateValues: TG_TEMPLATES as Readonly<Record<string, string>>,
};
