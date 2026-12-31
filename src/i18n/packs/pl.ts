import { PL_PART_1 } from './pl/part1';
import { PL_PART_2 } from './pl/part2';
import { PL_PART_3, PL_TEMPLATES } from './pl/part3';

export const PL_PACK = {
  staticValues: [...PL_PART_1, ...PL_PART_2, ...PL_PART_3] as readonly string[],
  templateValues: PL_TEMPLATES as Readonly<Record<string, string>>,
};
