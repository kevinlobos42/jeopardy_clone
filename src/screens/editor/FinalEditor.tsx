
import type { Draft } from "../../editor/draft.ts";
import { canRemoveFinal, type DraftAction } from "../../editor/useDraft.ts";
import { FieldLabel, inputClass, MediaField, PlusIcon, SmallButton } from "./editorUi.tsx";


export function FinalEditor({ draft, dispatch }: { draft: Draft; dispatch: (action: DraftAction) => void }) {
  const final = draft.final;

  if (!final) {
    return (
      <section className="mx-auto flex max-w-xl flex-col items-center gap-4 rounded-[18px] border border-line bg-surface p-8 text-center">
        <h2 className="m-0 font-display text-[26px] font-bold">No final round</h2>
        <p className="m-0 text-[16px] text-muted">The game ends after the last round. Add a final round for a wager-everything finish.</p>
        <SmallButton variant="primary" onClick={() => dispatch({ type: "addFinal" })} className="h-11 px-5">
          <PlusIcon /> Add a final round
        </SmallButton>
      </section>
    );
  }

  const update = (changes: Extract<DraftAction, { type: "updateFinal" }>["changes"]) => dispatch({ type: "updateFinal", changes });
  const hasWork = final.topic.trim() !== "" || final.question.trim() !== "" || final.answer.trim() !== "";

  return (
    <div className="flex flex-wrap items-start gap-8">
      <section aria-labelledby="final-h" className="flex min-w-[320px] flex-[1_1_520px] flex-col gap-5 rounded-[18px] border border-line bg-surface p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 id="final-h" className="m-0 font-display text-[26px] font-bold">
            Final round
          </h2>
          <SmallButton
            variant="danger"
            disabled={!canRemoveFinal(draft)}
            title={canRemoveFinal(draft) ? undefined : "A game needs at least one round or a final"}
            onClick={() => {
              if (!hasWork || window.confirm("Remove the final round?")) dispatch({ type: "removeFinal" });
            }}
          >
            Remove final round
          </SmallButton>
        </div>
        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="final-topic">Category</FieldLabel>
          <input
            id="final-topic"
            value={final.topic}
            onChange={(e) => update({ topic: e.target.value })}
            className={`${inputClass} h-12 py-0 font-display text-[18px] font-bold uppercase`}
          />
        </div>
        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="final-q">Clue</FieldLabel>
          <textarea id="final-q" rows={3} value={final.question} onChange={(e) => update({ question: e.target.value })} className={`${inputClass} resize-y text-[17px]`} />
        </div>
        <MediaField id="final-qm" label="Clue file (optional)" media={final.questionMedia} onChange={(m) => update({ questionMedia: m })} />
        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="final-a">Answer</FieldLabel>
          <input id="final-a" value={final.answer} onChange={(e) => update({ answer: e.target.value })} className={`${inputClass} h-12 py-0 text-[17px]`} />
        </div>
        <MediaField id="final-am" label="Answer file (optional)" media={final.answerMedia} onChange={(m) => update({ answerMedia: m })} />
      </section>
    </div>
  );
}
