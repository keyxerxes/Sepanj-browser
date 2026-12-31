import { LRC_PART_1 } from './lrc/part1';
import { LRC_PART_2 } from './lrc/part2';
import { LRC_PART_3, LRC_TEMPLATES } from './lrc/part3';

export const LRC_PACK = {
  staticValues: [...LRC_PART_1, ...LRC_PART_2, ...LRC_PART_3] as readonly string[],
  templateValues: LRC_TEMPLATES as Readonly<Record<string, string>>,
};
