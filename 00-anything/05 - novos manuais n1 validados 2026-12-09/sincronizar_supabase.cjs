const fs = require("fs");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");

const envPath = path.resolve(__dirname, "../../.env.local");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf-8");
  envContent.split("\n").forEach((line) => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith("#")) {
      const [key, ...rest] = trimmed.split("=");
      if (key && rest.length) {
        process.env[key.trim()] = rest.join("=").trim();
      }
    }
  });
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Credenciais do Supabase ausentes em .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);
const instalacoes = require("../../src/data/instalacao.json");

async function syncNovos() {
  let manuaisSync = 0;
  let passosSync = 0;

  for (const [nomeCategoria, lista] of Object.entries(instalacoes)) {
    const novos = lista.filter((m) => m.id >= 58);
    if (novos.length === 0) continue;

    const { data: cat, error: errCat } = await supabase
      .from("categorias")
      .upsert({ nome: nomeCategoria }, { onConflict: "nome" })
      .select()
      .single();

    if (errCat) {
      throw new Error(`Erro categoria ${nomeCategoria}: ${errCat.message}`);
    }

    for (const manual of novos) {
      const { error: errManual } = await supabase.from("manuais").upsert(
        {
          id: manual.id,
          nome: manual.nome,
          descricao: manual.descricao,
          categoria_id: cat.id,
          gerado_por_ia: false,
          aprovado: true,
        },
        { onConflict: "id" }
      );

      if (errManual) {
        throw new Error(`Erro manual ${manual.id}: ${errManual.message}`);
      }
      manuaisSync++;

      for (const passo of manual.passo_passo || []) {
        const { error: errPasso } = await supabase.from("passos").upsert(
          {
            manual_id: manual.id,
            passo: passo.passo,
            titulo: passo.titulo,
            descricao: passo.descricao,
            imagem: passo.imagem || null,
          },
          { onConflict: "manual_id,passo" }
        );
        if (errPasso) {
          throw new Error(`Erro passo ${manual.id}.${passo.passo}: ${errPasso.message}`);
        }
        passosSync++;
      }
    }
  }

  console.log(`Sincronizado com sucesso: ${manuaisSync} manuais e ${passosSync} passos.`);
}

syncNovos().catch((err) => {
  console.error(err);
  process.exit(1);
});
