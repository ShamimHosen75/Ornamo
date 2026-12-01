import type { Category, Item, Party } from "@prisma/client";
import { ActionForm, SubmitButton, type FormAction } from "@/components/ui/ActionForm";
import { Field } from "@/components/ui";
import { KARATS, karatLabel } from "@/lib/format";

export const ItemForm = ({
  action,
  categories,
  suppliers,
  item,
  opening,
}: {
  action: FormAction;
  categories: Category[];
  suppliers: Party[];
  item?: Item;
  opening?: boolean;
}) => (
  <ActionForm action={action} resetOnOk={false} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    <Field label="Product name" className="sm:col-span-2">
      <input name="name" required defaultValue={item?.name} placeholder="e.g. 22K Filigree bangle" className="input" />
    </Field>
    <Field label="Barcode / tag">
      <input name="barcode" defaultValue={item?.barcode} placeholder="Auto if blank" className="input font-mono" />
    </Field>
    <Field label="Category">
      <select name="categoryId" defaultValue={item?.categoryId ?? ""} className="input">
        <option value="">—</option>
        {categories.filter((c) => !c.parentId).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
    </Field>
    <Field label="Sub category">
      <select name="subCategoryId" defaultValue={item?.subCategoryId ?? ""} className="input">
        <option value="">—</option>
        {categories.filter((c) => !c.parentId).map((p) => {
          const subs = categories.filter((c) => c.parentId === p.id);
          return subs.length ? (
            <optgroup key={p.id} label={p.name}>
              {subs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </optgroup>
          ) : null;
        })}
      </select>
    </Field>
    <Field label="Karat">
      <select name="karat" defaultValue={item?.karat ?? "K22"} className="input">
        {KARATS.map((k) => <option key={k} value={k}>{karatLabel[k]}</option>)}
      </select>
    </Field>
    <Field label="Gross weight (g)">
      <input name="grossWeight" type="number" step="0.001" min="0" required defaultValue={item?.grossWeight} className="input" />
    </Field>
    <Field label="Stone weight (g)">
      <input name="stoneWeight" type="number" step="0.001" min="0" defaultValue={item?.stoneWeight ?? 0} className="input" />
    </Field>
    <Field label="Stone value (৳)">
      <input name="stoneValue" type="number" step="any" min="0" defaultValue={item?.stoneValue ?? 0} className="input" />
    </Field>
    <Field label="Atha / lac weight (g)">
      <input name="athaWeight" type="number" step="0.001" min="0" defaultValue={item?.athaWeight ?? 0} className="input" />
    </Field>
    <Field label="Atha price (৳)">
      <input name="athaValue" type="number" step="any" min="0" defaultValue={item?.athaValue ?? 0} className="input" />
    </Field>
    <Field label="Mina / enamel weight (g)">
      <input name="minaWeight" type="number" step="0.001" min="0" defaultValue={item?.minaWeight ?? 0} className="input" />
    </Field>
    <Field label="Mina price (৳)">
      <input name="minaValue" type="number" step="any" min="0" defaultValue={item?.minaValue ?? 0} className="input" />
    </Field>
    <Field label="Making charge">
      <input name="makingCharge" type="number" step="any" min="0" required defaultValue={item?.makingCharge ?? 600} className="input" />
    </Field>
    <Field label="Making type">
      <select name="makingType" defaultValue={item?.makingType ?? "PER_GRAM"} className="input">
        <option value="PER_GRAM">Per gram (৳/g)</option>
        <option value="PERCENT">Percent of gold value</option>
        <option value="FLAT">Flat amount</option>
      </select>
    </Field>
    <Field label="Cost price (৳)">
      <input name="costPrice" type="number" step="any" min="0" defaultValue={item?.costPrice ?? 0} className="input" />
    </Field>
    {!item && (
      <Field label="Keep it in">
        <select name="location" defaultValue="SHOWCASE" className="input">
          <option value="SHOWCASE">Showcase</option>
          <option value="VAULT">Vault</option>
          <option value="REPAIR">At repair</option>
          <option value="PERSONAL">Personal</option>
        </select>
      </Field>
    )}
    <Field label="Supplier / karigar">
      <select name="supplierId" defaultValue={item?.supplierId ?? ""} className="input">
        <option value="">—</option>
        {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
    </Field>
    <Field label="Note" className="sm:col-span-2 lg:col-span-4">
      <input name="note" defaultValue={item?.note ?? ""} className="input" />
    </Field>
    {!item && (
      <label className="col-span-full flex items-start gap-2 rounded-xl border border-dashed border-ink-200 bg-ivory p-3 text-sm text-ink-600">
        <input type="checkbox" name="isOpening" defaultChecked={opening} className="mt-0.5 accent-ink-900" />
        <span><b className="text-ink-800">Opening balance product.</b> Stock you already had before using Ornamo. It skips approval and is not counted as a purchase.</span>
      </label>
    )}
    <p className="col-span-full -mt-1 text-xs text-ink-400">Net (billed) weight = gross − stone − atha − mina.</p>
    <div className="col-span-full flex justify-end">
      <SubmitButton>{item ? "Save changes" : "Add to stock"}</SubmitButton>
    </div>
  </ActionForm>
);
