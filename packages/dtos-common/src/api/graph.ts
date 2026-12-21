import * as z from "zod/mini";

const coordinate = z.number().check(z.minimum(-200), z.maximum(200));
const community = z.object({
  name: z.string().check(z.minLength(1), z.maxLength(48)),
  color: z.string().check(z.regex(/^#[0-9a-f]{6}$/i)),
  center: z.tuple([coordinate, coordinate, coordinate]),
});

export const GraphResponseSchema = z.object({
  seed: z.uint32(),
  communities: z.array(community).check(z.minLength(2), z.maxLength(32)),
});

export type GraphResponse = z.infer<typeof GraphResponseSchema>;
