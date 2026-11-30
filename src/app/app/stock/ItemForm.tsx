import type { Category, Item, Party } from "@prisma/client";
import { ActionForm, SubmitButton, type FormAction } from "@/components/ui/ActionForm";
import { Field } from "@/components/ui";
import { KARATS, karatLabel } from "@/lib/format";

export const ItemForm = ({
  action,
  categories,
  suppliers,
  item,
}: {
  action: FormAction;
  categories: Category[];
  suppliers: Party[];
  item?: Item;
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
        {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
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
    <div className="col-span-full flex justify-end">
      <SubmitButton>{item ? "Save changes" : "Add to stock"}</SubmitButton>
    </div>
  </ActionForm>
);
