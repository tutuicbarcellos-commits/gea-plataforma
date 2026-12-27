import test from "node:test";
import assert from "node:assert/strict";
import { prepararConsulta, consultaSegura, relevancia } from "../backend/src/modules/estudos/pesquisa-educacional.mjs";

// Consultas representativas com títulos sintéticos para isolar o algoritmo.
// Um teste verde valida recuperação lexical; não confirma disponibilidade
// de conteúdo real, cobertura do catálogo, nem qualidade pedagógica.
const porMateria = {
  matematica: ["Frações","Porcentagem","Equação do primeiro grau","Equação do segundo grau","Função quadrática","Função exponencial","Função afim","Trigonometria","Lei dos senos","Lei dos cossenos","Análise combinatória","Probabilidade","Polinômios","Geometria espacial","Geometria plana","Estatística","Teorema de Pitágoras","Logaritmos","Progressões geométricas","Razão e proporção"],
  fisica: ["Termodinâmica","Calor sensível","Calor latente","Energia cinética","Energia potencial","Ondas mecânicas","Acústica","Movimento retilíneo uniforme","Movimento uniformemente variado","Impulso e quantidade de movimento","Óptica geométrica","Espelhos planos","Lentes convergentes","Pressão atmosférica","Eletromagnetismo","Leis de Newton"],
  quimica: ["Cinética química","Equilíbrio químico","Ligações químicas","Estequiometria","Tabela periódica","Ácidos e bases","Óxidos","Química orgânica","Hidrocarbonetos","Forças intermoleculares","Geometria molecular"],
  biologia: ["Fotossíntese","Replicação do DNA","Síntese proteica","Primeira Lei de Mendel","Segunda Lei de Mendel","Mitose","Meiose","Sistema respiratório","Sistema circulatório","Classificação dos seres vivos","Respiração celular","Cadeias alimentares","Ciclos biogeoquímicos","Ecologia","Citologia"],
  historia: ["Revolução Russa","Guerra Fria","Revolução Francesa","Grécia Antiga","Roma Antiga","Feudalismo","Independência do Brasil","Brasil Colônia","Iluminismo","Renascimento cultural","Revolução Industrial","Era Vargas"],
  geografia: ["Gentrificação","Globalização","Hidrografia","Biomas brasileiros","Clima tropical","Bacias hidrográficas","Placas tectônicas","Migração populacional","Cartografia","Urbanização","Agricultura familiar"],
  linguagens: ["Figuras de linguagem","Concordância verbal","Concordância nominal","Sujeito e predicado","Verbos","Pronomes relativos","Complemento nominal","Interpretação de texto","Redação do ENEM","Gêneros textuais","Romantismo brasileiro","Modernismo brasileiro","Simple past","Present perfect","Present continuous","Modal verbs"],
  humanas: ["Existencialismo","Ética aristotélica","Filosofia de Platão","Filosofia de Sócrates","Contrato social","Cultura e sociedade","Desigualdade social","Cidadania","Diversidade religiosa","Religiões afro-brasileiras","Arte barroca","Impressionismo","Ritmo musical","Sistema locomotor","Capacidades físicas","História do esporte"],
};

for(const [materia,termos] of Object.entries(porMateria)){
  for(const assunto of termos){
    test(`[fixture ${materia}] pesquisa ${assunto}`,()=>{
      const consulta=prepararConsulta(assunto);
      assert.equal(consultaSegura(assunto),true);
      const compativel=relevancia(consulta,assunto+" - videoaula",assunto+" explicado para estudantes");
      const distrator=relevancia(consulta,"Notícias esportivas - futebol");
      assert.ok(compativel>=.9, `relevância insuficiente: ${compativel}`);
      assert.equal(distrator,0);
    });
  }
}

test("consulta sem acento, frases e abreviações",()=>{
  for(const [consulta,titulo] of [
    ["fotossintse","Fotossíntese"],
    ["como calcular probablidade","Probabilidade"],
    ["equacao de segundo grau","Equação do segundo grau"],
    ["equação 2º grau","Equação do segundo grau"],
    ["1ª lei de mendel","Primeira Lei de Mendel"],
    ["duplicação do DNA","Replicação do DNA"],
    ["sintese de proteinas","Síntese proteica"],
    ["movimento uniforme","Movimento retilíneo uniforme"],
    ["past simple","Simple past"],
    ["o que é gentrificacao","Gentrificação"],
  ]) assert.ok(relevancia(prepararConsulta(consulta),titulo)>0,consulta);
});
test("consulta ambígua não é fabricada nem equiparada a tópico remoto",()=>{
  assert.equal(relevancia(prepararConsulta("energia"),"Análise combinatória"),0);
  assert.ok(relevancia(prepararConsulta("energia"),"Energia cinética")>0);
  assert.ok(relevancia(prepararConsulta("energia"),"Energia potencial")>0);
  assert.equal(relevancia(prepararConsulta("calor sensível"),"Calor latente"),0);
  assert.equal(relevancia(prepararConsulta("Lei dos senos"),"Lei dos cossenos"),0);
});


test("descrição repetida não compensa título fora do assunto ou ordinal incompatível",()=>{
  assert.equal(relevancia(prepararConsulta("replicação do DNA"),"Síntese proteica","replicação do DNA ".repeat(10)),0);
  for (const [assunto, oposto, correto] of [
    ["segunda lei de mendel","1ª lei de Mendel", "2ª lei de Mendel"],
    ["primeira lei de mendel","2ª lei de Mendel", "1ª lei de Mendel"],
    ["equação do segundo grau","equação de 1º grau", "equação de 2º grau"],
    ["equação do primeiro grau","equação de 2º grau", "equação de 1º grau"],
  ]) {
    const consulta=prepararConsulta(assunto);
    assert.equal(relevancia(consulta,oposto+" - videoaula",assunto),0);
    assert.ok(relevancia(consulta,correto+" - aula do 1º ano",assunto)>0);
  }
});
