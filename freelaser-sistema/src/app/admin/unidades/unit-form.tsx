import { saveUnit } from "../actions/catalog";
import { AdminForm, Field, ImageInput, PageTitle, Toggle } from "@/components/admin/ui";

const WD = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

type Unit = {
  id: string; name: string; address: string; city: string; state: string; cep: string | null; phone: string | null; whatsapp: string | null; mapUrl: string | null; image: string | null; active: boolean;
  capacity: number; slotMinutes: number; bufferMinutes: number; minAdvanceHours: number; maxAdvanceDays: number;
  hours: { weekday: number; open: string; close: string; closed: boolean }[];
};

export function UnitForm({ unit }: { unit: Unit | null }) {
  return (
    <>
      <PageTitle title={unit ? unit.name : "Nova unidade"} help="Endereço, horários e regras da agenda desta unidade." />
      <AdminForm action={saveUnit.bind(null, unit?.id ?? null)}>
        <section className="card grid gap-5 p-6 sm:grid-cols-2">
          <h2 className="text-2xl sm:col-span-2">Dados</h2>
          <Field label="Nome" wide><input name="name" defaultValue={unit?.name} required className="input" /></Field>
          <Field label="Endereço" wide><input name="address" defaultValue={unit?.address} required className="input" /></Field>
          <Field label="Cidade"><input name="city" defaultValue={unit?.city ?? "Salvador"} className="input" /></Field>
          <Field label="UF"><input name="state" defaultValue={unit?.state ?? "BA"} maxLength={2} className="input" /></Field>
          <Field label="CEP"><input name="cep" defaultValue={unit?.cep ?? ""} className="input" /></Field>
          <Field label="Telefone"><input name="phone" defaultValue={unit?.phone ?? ""} className="input" /></Field>
          <Field label="WhatsApp da unidade (opcional)" help="Vazio = usa o WhatsApp geral."><input name="whatsapp" defaultValue={unit?.whatsapp ?? ""} className="input" /></Field>
          <Field label="Link do mapa (Como chegar)"><input name="mapUrl" defaultValue={unit?.mapUrl ?? ""} className="input" /></Field>
          <ImageInput name="image" label="Foto" defaultValue={unit?.image} />
          <div className="self-center"><Toggle name="active" defaultChecked={unit?.active ?? true} label="Mostrar no site e aceitar agendamentos" /></div>
        </section>
        <section className="card p-6">
          <h2 className="mb-4 text-2xl">Horário de funcionamento</h2>
          <div className="grid gap-2">
            {WD.map((label, wd) => {
              const h = unit?.hours.find((x) => x.weekday === wd);
              return (
                <div key={wd} className="flex flex-wrap items-center gap-3 rounded-2xl bg-bg p-3">
                  <label className="flex w-36 items-center gap-2 font-semibold">
                    <input type="checkbox" name={`on${wd}`} defaultChecked={h ? !h.closed : wd !== 0} className="size-4 accent-[var(--brand)]" /> {label}
                  </label>
                  <input type="time" name={`open${wd}`} defaultValue={h?.open ?? "09:00"} className="input !w-32" aria-label={`${label}: abre`} />
                  <span>às</span>
                  <input type="time" name={`close${wd}`} defaultValue={h?.close ?? "20:00"} className="input !w-32" aria-label={`${label}: fecha`} />
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-muted">Desmarque o dia para deixar a unidade fechada.</p>
        </section>
        <section className="card grid gap-5 p-6 sm:grid-cols-3">
          <h2 className="text-2xl sm:col-span-3">Regras da agenda</h2>
          <Field label="Salas/equipamentos" help="Quantos atendimentos ao mesmo tempo."><input name="capacity" type="number" min={1} defaultValue={unit?.capacity ?? 1} className="input" /></Field>
          <Field label="Grade de horários (min)" help="Ex.: 30 = 09:00, 09:30…"><input name="slotMinutes" type="number" min={5} defaultValue={unit?.slotMinutes ?? 30} className="input" /></Field>
          <Field label="Intervalo entre atendimentos (min)"><input name="bufferMinutes" type="number" min={0} defaultValue={unit?.bufferMinutes ?? 0} className="input" /></Field>
          <Field label="Antecedência mínima (horas)"><input name="minAdvanceHours" type="number" min={0} defaultValue={unit?.minAdvanceHours ?? 2} className="input" /></Field>
          <Field label="Agendar com até (dias)"><input name="maxAdvanceDays" type="number" min={1} defaultValue={unit?.maxAdvanceDays ?? 60} className="input" /></Field>
        </section>
      </AdminForm>
    </>
  );
}
