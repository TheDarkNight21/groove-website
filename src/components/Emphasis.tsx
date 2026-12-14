import { emphasize } from "@/lib/emphasis";

// A line of copy with one phrase set apart (see .accent in globals.css).
export function Emphasis({ line, phrase }: { line: string; phrase: string }) {
  return (
    <>
      {emphasize(line, phrase).map(({ text, strong }) =>
        strong ? (
          <em key={text} className="accent">
            {text}
          </em>
        ) : (
          text
        ),
      )}
    </>
  );
}
