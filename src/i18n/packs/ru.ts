import { RU_PART_1 } from './ru/part1';
import { RU_PART_2 } from './ru/part2';
import { RU_PART_3, RU_TEMPLATES } from './ru/part3';

export const RU_PACK = {
  staticValues: [...RU_PART_1, ...RU_PART_2, ...RU_PART_3] as readonly string[],
  templateValues: RU_TEMPLATES as Readonly<Record<string, string>>,
};
