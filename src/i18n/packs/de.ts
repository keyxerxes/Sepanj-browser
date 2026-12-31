import { DE_PART_1 } from './de/part1';
import { DE_PART_2 } from './de/part2';
import { DE_PART_3, DE_TEMPLATES } from './de/part3';

export const DE_PACK = {
  staticValues: [...DE_PART_1, ...DE_PART_2, ...DE_PART_3] as readonly string[],
  templateValues: DE_TEMPLATES as Readonly<Record<string, string>>,
};
