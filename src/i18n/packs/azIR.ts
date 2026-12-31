import { AZ_IR_PART_1 } from './azIR/part1';
import { AZ_IR_PART_2 } from './azIR/part2';
import { AZ_IR_PART_3, AZ_IR_TEMPLATES } from './azIR/part3';

export const AZ_IR_PACK = {
  staticValues: [...AZ_IR_PART_1, ...AZ_IR_PART_2, ...AZ_IR_PART_3] as readonly string[],
  templateValues: AZ_IR_TEMPLATES as Readonly<Record<string, string>>,
};
