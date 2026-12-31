import { PRS_PART_1 } from './prs/part1';
import { PRS_PART_2 } from './prs/part2';
import { PRS_PART_3, PRS_TEMPLATES } from './prs/part3';

export const PRS_PACK = {
  staticValues: [...PRS_PART_1, ...PRS_PART_2, ...PRS_PART_3] as readonly string[],
  templateValues: PRS_TEMPLATES as Readonly<Record<string, string>>,
};
