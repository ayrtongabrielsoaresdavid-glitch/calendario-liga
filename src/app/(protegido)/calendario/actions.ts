"use server";
// Server Actions dos eventos: criar, editar e apagar.
// Rodam SÓ no servidor. Cada uma confere o papel de novo (segunda camada),
// e o banco confere mais uma vez pelo RLS (terceira camada).
import { exigirPapel } from "@/lib/auth/papeis";
import { criarClienteServidor } from "@/lib/supabase/server";
import { deEntradaDataHora, deEntradaDia } from "@/lib/datas";

export type EstadoFormulario = {
  erro?: string;
  /** Muda a cada salvamento bem-sucedido; o formulário usa isso para fechar. */
  salvoEm?: number;
};

const LIMITES = { titulo: 200, local: 300, descricao: 5000 };

function texto(formData: FormData, campo: string) {
  const valor = formData.get(campo);
  return typeof valor === "string" ? valor.trim() : "";
}

/** Traduz erros do banco para mensagens que qualquer pessoa entende. */
function mensagemDeErro(codigo?: string) {
  if (codigo === "42501") return "Você não tem permissão para alterar eventos.";
  if (codigo === "23514") return "Confira as datas: o fim não pode ser antes do início.";
  if (codigo === "23503") return "A categoria escolhida não existe mais. Escolha outra.";
  return "Não foi possível salvar. Tente novamente.";
}

export async function salvarEvento(
  _estadoAnterior: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  await exigirPapel("editor");

  const id = texto(formData, "id");
  const titulo = texto(formData, "titulo");
  const local = texto(formData, "local");
  const descricao = texto(formData, "descricao");
  const categoriaId = texto(formData, "categoria_id");
  const diaInteiro = formData.get("dia_inteiro") === "on";

  // ---- Validação (o navegador também valida, mas nunca confiamos só nele)
  if (!titulo) return { erro: "Dê um título ao evento." };
  if (titulo.length > LIMITES.titulo) return { erro: "O título está longo demais." };
  if (local.length > LIMITES.local) return { erro: "O local está longo demais." };
  if (descricao.length > LIMITES.descricao) return { erro: "A descrição está longa demais." };

  let inicio: string;
  let fim: string;
  try {
    if (diaInteiro) {
      // Convenção do projeto: fim = meia-noite do ÚLTIMO dia (inclusivo).
      inicio = deEntradaDia(texto(formData, "inicio_dia"));
      fim = deEntradaDia(texto(formData, "fim_dia") || texto(formData, "inicio_dia"));
    } else {
      inicio = deEntradaDataHora(texto(formData, "inicio"));
      fim = deEntradaDataHora(texto(formData, "fim"));
    }
  } catch {
    return { erro: "Preencha as datas corretamente." };
  }
  if (new Date(fim) < new Date(inicio)) {
    return { erro: "O fim não pode ser antes do início." };
  }

  const dados = {
    titulo,
    local: local || null,
    descricao: descricao || null,
    categoria_id: categoriaId || null,
    dia_inteiro: diaInteiro,
    inicio,
    fim,
  };

  // Autoria (criado_por / atualizado_por) é preenchida pelo próprio banco.
  const supabase = await criarClienteServidor();
  if (id) {
    const { data, error } = await supabase.from("eventos").update(dados).eq("id", id).select("id");
    if (error) return { erro: mensagemDeErro(error.code) };
    if (!data?.length) return { erro: "Este evento não existe mais ou você não pode editá-lo." };
  } else {
    const { error } = await supabase.from("eventos").insert(dados);
    if (error) return { erro: mensagemDeErro(error.code) };
  }

  return { salvoEm: Date.now() };
}

export async function apagarEvento(id: string): Promise<{ erro?: string }> {
  await exigirPapel("editor");
  if (!id) return { erro: "Evento inválido." };

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from("eventos").delete().eq("id", id).select("id");
  if (error) return { erro: mensagemDeErro(error.code) };
  if (!data?.length) return { erro: "Este evento não existe mais ou você não pode apagá-lo." };
  return {};
}
