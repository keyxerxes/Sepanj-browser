import { BAL_PART_1 } from './bal/part1';
import { BAL_PART_2 } from './bal/part2';
import { BAL_PART_3, BAL_TEMPLATES } from './bal/part3';

export const BAL_PACK = {
  staticValues: [...BAL_PART_1, ...BAL_PART_2, ...BAL_PART_3] as readonly string[],
  templateValues: BAL_TEMPLATES as Readonly<Record<string, string>>,
};
