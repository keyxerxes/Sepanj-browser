import { CKB_PART_1 } from './ckb/part1';
import { CKB_PART_2 } from './ckb/part2';
import { CKB_PART_3, CKB_TEMPLATES } from './ckb/part3';

export const CKB_PACK = {
  staticValues: [...CKB_PART_1, ...CKB_PART_2, ...CKB_PART_3] as readonly string[],
  templateValues: CKB_TEMPLATES as Readonly<Record<string, string>>,
};
