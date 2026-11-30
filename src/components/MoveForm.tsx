import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { moveItems } from "@/app/app/stock/actions";

/** Scan several tags and move them in one go. */
export const BulkMoveForm = ({ defaultTo, title = "Move items" }: { defaultTo?: string; title?: string }) => (
  <ActionForm action={moveItems} className="space-y-3">
    <div>
      <label className="label">{title}: scan or paste tags</label>
      <textarea name="barcodes" rows={4} required placeholder={"ORN100204\nORN100219"} className="input font-mono" />
    </div>
    <div className="grid grid-cols-2 gap-2">
      <select name="to" defaultValue={defaultTo ?? ""} required className="input">
        <option value="" disabled>Move to…</option>
        <option value="SHOWCASE">Showcase</option>
        <option value="VAULT">Vault</option>
        <option value="REPAIR">At repair</option>
        <option value="PERSONAL">Personal</option>
      </select>
      <input name="note" placeholder="Note" className="input" />
    </div>
    <SubmitButton className="btn-primary w-full">Move</SubmitButton>
  </ActionForm>
);
