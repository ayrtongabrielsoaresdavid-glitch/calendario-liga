// Funções de data. Todo o calendário mostra o horário de Brasília,
// não importa o fuso do computador de quem está vendo.
//
// Temporal é a nova API de datas do JavaScript (aqui via polyfill, que já
// vem com o FullCalendar). Ela converte fusos corretamente, inclusive se
// o Brasil voltar a ter horário de verão.
import { Temporal } from "temporal-polyfill";

export const FUSO = "America/Sao_Paulo";

/** Instante (ISO) → "AAAA-MM-DDTHH:mm" no horário de Brasília (para <input type="datetime-local">). */
export function paraEntradaDataHora(iso: string): string {
  return Temporal.Instant.from(new Date(iso).toISOString())
    .toZonedDateTimeISO(FUSO)
    .toPlainDateTime()
    .toString({ smallestUnit: "minute" });
}

/** "AAAA-MM-DDTHH:mm" digitado (horário de Brasília) → instante ISO para o banco. */
export function deEntradaDataHora(valor: string): string {
  return Temporal.PlainDateTime.from(valor).toZonedDateTime(FUSO).toInstant().toString();
}

/** "AAAA-MM-DD" → instante ISO da meia-noite desse dia em Brasília. */
export function deEntradaDia(dia: string): string {
  return Temporal.PlainDate.from(dia).toZonedDateTime({ timeZone: FUSO }).toInstant().toString();
}

/** "2026-12-01" de uma data, no fuso de Brasília. */
export function diaNoFuso(data: Date | string): string {
  // en-CA formata como AAAA-MM-DD, que é o formato que precisamos.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(data));
}

/** Soma dias a "AAAA-MM-DD" e devolve no mesmo formato. */
export function somarDias(dia: string, dias: number): string {
  const d = new Date(`${dia}T12:00:00Z`); // meio-dia evita erros de horário de verão
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** Texto amigável do horário de um evento, ex.: "terça-feira, 1 de dezembro · 19:00 – 21:00". */
export function descreverHorario(inicio: Date, fim: Date, diaInteiro: boolean): string {
  const dia = (d: Date) =>
    new Intl.DateTimeFormat("pt-BR", {
      timeZone: FUSO,
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(d);
  const hora = (d: Date) =>
    new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" }).format(d);

  const mesmoDia = diaNoFuso(inicio) === diaNoFuso(fim);
  if (diaInteiro) {
    return mesmoDia ? `${dia(inicio)} · dia inteiro` : `${dia(inicio)} até ${dia(fim)}`;
  }
  return mesmoDia
    ? `${dia(inicio)} · ${hora(inicio)} – ${hora(fim)}`
    : `${dia(inicio)}, ${hora(inicio)} até ${dia(fim)}, ${hora(fim)}`;
}
