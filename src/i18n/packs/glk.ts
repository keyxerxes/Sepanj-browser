import { GLK_PART_1 } from './glk/part1';
import { GLK_PART_2 } from './glk/part2';
import { GLK_PART_3, GLK_TEMPLATES } from './glk/part3';

export const GLK_PACK = {
  staticValues: [...GLK_PART_1, ...GLK_PART_2, ...GLK_PART_3] as readonly string[],
  templateValues: GLK_TEMPLATES as Readonly<Record<string, string>>,
};
